import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { IconChevronDown, IconChevronRight, IconSearch } from "../../icons";
import { Input } from "../../ui";
import { PixelAvatar } from "./PixelAvatar";
import { TeamStatusGlyph } from "./TeamStatusGlyph";
import { matchTeamTaskRows, teamSearchVisible, teamTaskGroups, type TeamTaskGroup } from "../../../lib/team-workbench";
import type { TaskRow } from "../../../lib/team-presentation";
import type { TaskTarget } from "./team-workbench-callbacks";

/** §4.5 and §5.9–§5.10: the divider belongs to the workbench; this is the tasks section. */
export function TeamWorkbenchTasks({ rows, paused, onOpenTask }: {
  rows: readonly TaskRow[];
  paused: boolean;
  onOpenTask: (target: TaskTarget) => void;
}) {
  const { t } = useTranslation();
  const groups = useMemo(() => teamTaskGroups(rows, paused), [rows, paused]);
  const [openState, setOpenState] = useState<Record<string, boolean>>({});
  const [query, setQuery] = useState("");
  const showSearch = teamSearchVisible(rows);
  const matches = useMemo(() => matchTeamTaskRows(rows, query), [rows, query]);
  const searching = query.trim().length > 0;
  const ordinalOf = useMemo(() => new Map(rows.map((row) => [row.task.taskId, row.ordinal])), [rows]);
  const refs = (taskIds: readonly string[]) => taskIds
    .map((taskId) => ordinalOf.get(taskId))
    .filter((value): value is number => typeof value === "number")
    .sort((a, b) => a - b)
    .map((value) => `#${value}`)
    .join(" ");
  return (
    <>
      <div className="team-wb-section" data-testid="team-tasks-heading" data-count={rows.length}>
        <span>{t("team.workbench.tasks")}</span>
        <span className="team-wb-count">{rows.length}</span>
      </div>
      {showSearch ? (
        <label className="team-wb-search">
          <IconSearch size={14} aria-hidden />
          <Input type="search" className="team-wb-search-input" data-testid="team-task-search"
            value={query} placeholder={t("team.workbench.searchTasks")}
            aria-label={t("team.workbench.searchTasks")}
            onChange={(event) => setQuery(event.currentTarget.value)} />
        </label>
      ) : null}
      {rows.length === 0 ? <p className="team-wb-empty">{t("team.noTasks")}</p> : null}
      {groups.map((group) => {
        const matching = searching ? group.rows.filter((row) => matches.has(row.task.taskId)) : group.rows;
        if (searching && matching.length === 0) return null;
        const open = openState[group.id] ?? group.open;
        const expanded = open || searching;
        return (
          <div key={group.id} className="team-wb-group-block">
            <GroupHeading group={group} open={open} onToggle={() => setOpenState((state) => ({ ...state, [group.id]: !open }))} />
            {expanded ? matching.map((row) => (
              <TaskRowView key={row.task.taskId} row={row} refs={refs} onOpen={() => onOpenTask({ taskId: row.task.taskId, subject: row.task.subject })} />
            )) : null}
          </div>
        );
      })}
    </>
  );
}

function GroupHeading({ group, open, onToggle }: { group: TeamTaskGroup; open: boolean; onToggle: () => void }) {
  const { t } = useTranslation();
  if (!group.collapsible) {
    return (
      <div className="team-wb-group" data-testid="team-task-group" data-group={group.id} data-open="true">
        <span>{t(group.labelKey)}</span>
        <span className="team-wb-count">{group.rows.length}</span>
      </div>
    );
  }
  return (
    <button type="button" className="team-wb-group team-wb-group-toggle" data-testid="team-task-group"
      data-group={group.id} data-open={open} aria-expanded={open} onClick={onToggle}>
      <span>{t(group.labelKey)}</span>
      <span className="team-wb-count">{group.rows.length}</span>
      {open ? <IconChevronDown size={12} aria-hidden /> : <IconChevronRight size={12} aria-hidden />}
    </button>
  );
}

function TaskRowView({ row, refs, onOpen }: { row: TaskRow; refs: (taskIds: readonly string[]) => string; onOpen: () => void }) {
  const { t } = useTranslation();
  const blocked = row.state === "blocked";
  return (
    <button type="button" className="team-wb-task" data-testid="team-task-row" data-task={row.task.taskId} data-state={row.state}
      title={row.task.subject} onClick={onOpen}>
      <TeamStatusGlyph state={row.state} decorative />
      <span className="team-wb-task-title">
        {t("team.workbench.taskRef", { number: row.ordinal, subject: row.task.subject })}
        {blocked ? <span className="team-wb-task-blocked" data-testid="team-task-blocked">{` ${t("team.workbench.blockedBy", { refs: refs(row.task.blockedBy) })}`}</span> : null}
      </span>
      {row.owner
        ? <span className="team-wb-owner"><PixelAvatar seed={row.owner.sessionId} size={14} /><span>{row.owner.displayName}</span></span>
        : <span className="team-wb-owner" data-unassigned="true">{t("team.unassigned")}</span>}
    </button>
  );
}
