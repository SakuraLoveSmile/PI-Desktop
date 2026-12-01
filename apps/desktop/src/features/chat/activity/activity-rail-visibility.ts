/** What the rail has to show, as counts and flags; the notices are the ones that matter (a "still loading" hint is not one). */
export type ActivityRailContent = {
  goals: number; plans: number; agents: number; processes: number; outputs: number; sources: number;
  /**
   * The session checklist opens a section of its own, and so does the Team's one 专家团
   * group (SPEC §4.7): the group itself decides what it holds — a snapshot, a pending
   * launch review, or the reason it could not be read — so the rail is told whether it
   * exists rather than how many rows it would draw.
   */
  todos: number; teamTasks: boolean;
  /** Running processes that announced a local address; the Servers section lists them apart from the processes. */
  servers: number;
  /** An unsupported host, a failed process list or an open process detail: shown in place of process rows. */
  processesNotice: boolean;
  /** The whole-session activity notice (failed or partial) for the sub-agents, and for the outputs and sources. */
  agentsNotice: boolean;
  resourcesNotice: boolean;
  /** Only part of the transcript is loaded, so the rail says so. */
  rangeNotice: boolean;
  suggestions: boolean;
  /** The skills section has references or suggestions to list; without them it only offers to propose some. */
  suggestionsHaveRows: boolean;
};

export type ActivityRailVisibility = {
  goals: boolean; plans: boolean; todos: boolean; teamTasks: boolean; live: boolean; artifacts: boolean; skills: boolean;
  processes: boolean;
  /** Nothing to show anywhere: the live section stays, with one line saying what will appear in it. */
  emptyHint: boolean;
};

/** An empty group or section is left out; only a rail with nothing at all keeps one hint line. */
export function activityRailVisibility(content: ActivityRailContent): ActivityRailVisibility {
  const processes = content.processes > 0 || content.processesNotice;
  const live = content.agents > 0 || processes || content.agentsNotice || content.rangeNotice;
  const artifacts = content.outputs > 0 || content.sources > 0 || content.resourcesNotice;
  const anything = content.goals > 0 || content.plans > 0 || content.todos > 0 || content.teamTasks
    || content.servers > 0 || live || artifacts || (content.suggestions && content.suggestionsHaveRows);
  return {
    goals: content.goals > 0, plans: content.plans > 0, todos: content.todos > 0, teamTasks: content.teamTasks,
    live: live || !anything, artifacts, skills: content.suggestions,
    processes, emptyHint: !anything,
  };
}
