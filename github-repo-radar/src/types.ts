export interface RepoSegment {
  owner: string;
  repo: string;
}

export interface RepoRadarSnapshot extends RepoSegment {
  url: string;
  readme: string;
  files: string[];
  languages: string[];
  signals: RadarSignals;
  architectureNotes: string[];
  auditPrompt: string;
}

export interface RadarSignals {
  languageFrameworkGuess: string;
  appLikelyShape: string;
  dependencyStyle: string;
  buildTestHints: string[];
  deployHints: string[];
  risks: string[];
}
