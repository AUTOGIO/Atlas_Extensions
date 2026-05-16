import {
  countUniqueTabsInWindowForCluster,
  largestClusterUniqueTabsInWindow,
  mergeTabIntoClusters,
  removeTabFromClusters,
} from "./utils/clustering.js";
import {
  domainKeyFromUrl,
  pathTokensFromUrl,
  stripHashAndNormalize,
  tokenize,
} from "./utils/normalize.js";
import { areRelatedTabs } from "./utils/similarity.js";
import {
  isDomainExcluded,
  loadSession,
  loadSettings,
  saveSession,
  setPendingGate,
} from "./storage.js";
import type { ScopeGovernorSettings } from "./types.js";
import type { ResearchCluster, ScopeDecision, SessionMetadata, TabSnapshot } from "./types.js";
import { STORAGE_KEYS } from "./types.js";

const DEBOUNCE_RECOMPUTE_MS = 400;
const BANNER_COOLDOWN_MS = 90_000;

const debouncers = new Map<number, ReturnType<typeof setTimeout>>();

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create("sg_session_prune", { periodInMinutes: 5 });
});

chrome.alarms.onAlarm.addListener((a) => {
  if (a.name === "sg_session_prune") {
    void pruneSessionJob();
    return;
  }
  if (a.name === STORAGE_KEYS.pauseUntil) {
    void (async () => {
      const session = await loadSession();
      await saveSession({ ...session, blockingActive: false, scopePressure: false });
    })();
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  void onTabRemoved(tabId);
  const t = debouncers.get(tabId);
  if (t) clearTimeout(t);
  debouncers.delete(tabId);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === "complete" || changeInfo.url) {
    scheduleRecompute(tabId);
  }
});

chrome.tabs.onCreated.addListener((tab) => {
  if (tab.id !== undefined) scheduleRecompute(tab.id);
});

chrome.webNavigation.onCommitted.addListener((details) => {
  if (details.frameId !== 0) return;
  if (details.documentLifecycle === "prerender") return;
  void maybeGateNavigation(details.tabId, details.url);
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "sg:saveScope") {
    void saveScopeDecision(message.payload as ScopeDecision).then(() => sendResponse({ ok: true }));
    return true;
  }
  if (message?.type === "sg:getState") {
    void getPublicState().then(sendResponse);
    return true;
  }
  if (message?.type === "sg:pause") {
    void pauseResearch(15).then(() => sendResponse({ ok: true }));
    return true;
  }
  if (message?.type === "sg:override") {
    const note = String(message.reason ?? "");
    void recordOverride(note).then(() => sendResponse({ ok: true }));
    return true;
  }
  return false;
});

chrome.commands.onCommand.addListener((command) => {
  if (command === "open-scope-prompt") {
    void promptActiveTab();
  }
  if (command === "pause-research") {
    void pauseResearch(15);
  }
});

function scheduleRecompute(tabId: number): void {
  const existing = debouncers.get(tabId);
  if (existing) clearTimeout(existing);
  debouncers.set(
    tabId,
    setTimeout(() => {
      debouncers.delete(tabId);
      void recomputeForTab(tabId);
    }, DEBOUNCE_RECOMPUTE_MS)
  );
}

function tabToSnapshot(
  tab: chrome.tabs.Tab,
  url: string,
  openedAt: number,
  settings: ScopeGovernorSettings
): TabSnapshot | null {
  if (!tab.id || !url || (!url.startsWith("http://") && !url.startsWith("https://"))) return null;
  if (tab.incognito && settings.skipIncognito) return null;
  if (isDomainExcluded(url, settings.excludedDomains)) return null;

  const domainKey = domainKeyFromUrl(url);
  const normalizedUrl = stripHashAndNormalize(url);

  return {
    tabId: tab.id,
    windowId: tab.windowId,
    url,
    title: tab.title || "",
    openerTabId: tab.openerTabId,
    openedAt,
    incognito: !!tab.incognito,
    normalizedUrl,
    domainKey,
    titleTokens: tokenize(tab.title || ""),
    pathTokens: pathTokensFromUrl(url),
  };
}

async function recomputeForTab(tabId: number): Promise<void> {
  try {
    const settings = await loadSettings();
    const session = await loadSession();
    const now = Date.now();
    const windowMs = settings.windowMinutes * 60 * 1000;

    const tab = await chrome.tabs.get(tabId).catch(() => undefined);
    if (!tab?.id || !tab.url) return;

    const key = String(tabId);
    const firstSeen = session.tabFirstSeen[key] ?? now;
    const tabFirstSeen = { ...session.tabFirstSeen, [key]: firstSeen };
    const isFirstObservation = session.tabFirstSeen[key] === undefined;

    const snap = tabToSnapshot(tab, tab.url, firstSeen, settings);
    let nextSession: SessionMetadata = { ...session, tabFirstSeen };

    if (snap) {
      nextSession = {
        ...nextSession,
        clusters: mergeTabIntoClusters(snap, nextSession.clusters, now),
        recentOpens: isFirstObservation
          ? [...nextSession.recentOpens, { tabId: snap.tabId, at: now, domainKey: snap.domainKey }]
          : nextSession.recentOpens,
      };
    }

    const { count: clusterSize, clusterId } = largestClusterUniqueTabsInWindow(
      nextSession.clusters,
      windowMs,
      now
    );
    const cluster = nextSession.clusters.find((c) => c.id === clusterId);
    const uniqueInWindow = countUniqueTabsInWindowForCluster(cluster, windowMs, now);

    const paused = await isPaused();
    const thresholdExceeded = !paused && uniqueInWindow >= settings.threshold;

    if (thresholdExceeded) {
      const shouldBanner =
        !nextSession.lastBannerAt || now - nextSession.lastBannerAt > BANNER_COOLDOWN_MS;
      nextSession = {
        ...nextSession,
        scopePressure: true,
        blockingActive: settings.mode === "strict",
        lastThresholdExceededAt: now,
        lastBannerAt: shouldBanner ? now : nextSession.lastBannerAt,
      };
      await saveSession(nextSession);
      if (shouldBanner) {
        await notifyActiveWindow(settings.mode, clusterId);
      }
    } else {
      await saveSession({
        ...nextSession,
        scopePressure: false,
        blockingActive: false,
      });
    }

    await updateBadge(thresholdExceeded, Math.max(uniqueInWindow, clusterSize), settings.threshold);
  } catch {
    /* ignore transient tab errors */
  }
}

async function onTabRemoved(tabId: number): Promise<void> {
  const session = await loadSession();
  const { [String(tabId)]: _, ...restSeen } = session.tabFirstSeen;
  const next: SessionMetadata = {
    ...session,
    tabFirstSeen: restSeen,
    clusters: removeTabFromClusters(tabId, session.clusters),
    recentOpens: session.recentOpens.filter((r) => r.tabId !== tabId),
  };
  await saveSession(next);
}

async function maybeGateNavigation(tabId: number, url: string): Promise<void> {
  if (!url.startsWith("http://") && !url.startsWith("https://")) return;
  const settings = await loadSettings();
  const session = await loadSession();

  const paused = await isPaused();
  if (paused) return;
  if (!(await shouldBlock(url, tabId, settings, session))) return;

  const now = Date.now();
  const windowMs = settings.windowMinutes * 60 * 1000;
  const { clusterId } = largestClusterUniqueTabsInWindow(session.clusters, windowMs, now);
  const gateParams = new URLSearchParams();
  gateParams.set("target", url);
  if (clusterId) gateParams.set("cluster", clusterId);
  const gateUrl = `${chrome.runtime.getURL("ui/gate.html")}?${gateParams.toString()}`;
  await setPendingGate({ targetUrl: url, tabId, createdAt: Date.now() });
  await chrome.tabs.update(tabId, { url: gateUrl });
}

async function shouldBlock(
  url: string,
  tabId: number,
  settings: ScopeGovernorSettings,
  session: SessionMetadata
): Promise<boolean> {
  if (settings.mode !== "strict") return false;
  if (!session.blockingActive) return false;
  if (isDomainExcluded(url, settings.excludedDomains)) return false;
  const tab = await chrome.tabs.get(tabId).catch(() => undefined);
  if (tab?.incognito && settings.skipIncognito) return false;

  const now = Date.now();
  const windowMs = settings.windowMinutes * 60 * 1000;
  const { clusterId } = largestClusterUniqueTabsInWindow(session.clusters, windowMs, now);
  const cluster = session.clusters.find((c) => c.id === clusterId);
  if (!cluster) return false;

  const candidate = tabToSnapshot(
    tab ?? ({ id: tabId, windowId: -1, url, title: "", incognito: false } as chrome.tabs.Tab),
    url,
    session.tabFirstSeen[String(tabId)] ?? now,
    settings
  );
  if (!candidate) return false;

  const related = cluster.snapshots.some((s) => areRelatedTabs(s, candidate));
  if (!related) return false;

  const uniq = countUniqueTabsInWindowForCluster(cluster, windowMs, now);
  return uniq >= settings.threshold;
}

async function notifyActiveWindow(mode: string, clusterId?: string): Promise<void> {
  const win = await chrome.windows.getLastFocused({ populate: false }).catch(() => undefined);
  if (!win?.id) return;
  const tabs = await chrome.tabs.query({ active: true, windowId: win.id });
  const tab = tabs[0];
  if (!tab?.id || !tab.url?.startsWith("http")) return;

  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content.js"],
      world: "ISOLATED",
    });
    await chrome.tabs.sendMessage(tab.id, {
      type: mode === "strict" ? "sg:showModal" : "sg:showBanner",
      clusterId,
    });
  } catch {
    // Tab may deny injection (chrome://, PDF, store pages, etc.)
  }
}

async function promptActiveTab(): Promise<void> {
  const tab = await getActiveTab();
  if (!tab?.id || !tab.url?.startsWith("http")) return;
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content.js"],
    });
    await chrome.tabs.sendMessage(tab.id, { type: "sg:showModal" });
  } catch {
    const url = chrome.runtime.getURL("ui/gate.html");
    await chrome.tabs.create({ url });
  }
}

async function getActiveTab(): Promise<chrome.tabs.Tab | undefined> {
  const [t] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  return t;
}

async function updateBadge(alerting: boolean, count: number, _threshold: number): Promise<void> {
  if (alerting) {
    await chrome.action.setBadgeBackgroundColor({ color: "#B45309" });
    await chrome.action.setBadgeText({ text: String(Math.min(99, count)) });
  } else {
    await chrome.action.setBadgeText({ text: "" });
  }
}

async function saveScopeDecision(decision: ScopeDecision): Promise<void> {
  const session = await loadSession();
  let clusters = session.clusters;
  if (decision.clusterId) {
    clusters = clusters.filter((c) => c.id !== decision.clusterId);
  }
  await saveSession({
    ...session,
    clusters,
    scopePressure: false,
    blockingActive: false,
    lastBannerAt: undefined,
    lastDecision: { ...decision, recordedAt: Date.now() },
  });
}

async function recordOverride(note: string): Promise<void> {
  const session = await loadSession();
  await saveSession({
    ...session,
    blockingActive: false,
    scopePressure: false,
    lastBannerAt: undefined,
    overrideReasons: [...session.overrideReasons, { at: Date.now(), note: note.slice(0, 500) }],
  });
}

async function pauseResearch(minutes: number): Promise<void> {
  const until = Date.now() + minutes * 60 * 1000;
  await chrome.storage.session.set({ [STORAGE_KEYS.pauseUntil]: until });
  await chrome.alarms.create(STORAGE_KEYS.pauseUntil, { when: until });
  const session = await loadSession();
  await saveSession({
    ...session,
    blockingActive: false,
    scopePressure: false,
    lastBannerAt: undefined,
  });
  await chrome.action.setBadgeText({ text: "" });
}

async function isPaused(): Promise<boolean> {
  const raw = await chrome.storage.session.get(STORAGE_KEYS.pauseUntil);
  const until = raw[STORAGE_KEYS.pauseUntil] as number | undefined;
  return typeof until === "number" && until > Date.now();
}

async function pruneSessionJob(): Promise<void> {
  const session = await loadSession();
  const now = Date.now();
  const maxAge = 1000 * 60 * 60 * 2;
  const clusters: ResearchCluster[] = session.clusters
    .map((c) => ({
      ...c,
      snapshots: c.snapshots.filter((s) => now - s.openedAt < maxAge),
    }))
    .filter((c) => c.snapshots.length > 0);
  await saveSession({ ...session, clusters });
}

async function getPublicState(): Promise<{
  scopePressure: boolean;
  blockingActive: boolean;
  paused: boolean;
  lastDecision?: ScopeDecision;
}> {
  const session = await loadSession();
  return {
    scopePressure: session.scopePressure,
    blockingActive: session.blockingActive,
    paused: await isPaused(),
    lastDecision: session.lastDecision,
  };
}

void loadSession().catch(() => undefined);
