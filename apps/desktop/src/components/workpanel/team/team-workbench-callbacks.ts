/** Where a panel row sends the reader: a task tab, a member tab, or the member in the main window. */
export type TaskTarget = { taskId: string; subject?: string };
export type MemberTaskTarget = { memberSessionId: string; label?: string };
