import { useTranslation } from "react-i18next";
import type { MemberView } from "../../../lib/team-presentation";
import { PixelAvatar } from "./PixelAvatar";

/** A member drawn as role plus name with its pixel avatar; the one identity rendering every Team surface uses. */
export function MemberIdentity({ member, avatarSize = 20 }: { member: MemberView; avatarSize?: 12 | 16 | 20 }) {
  const { t } = useTranslation();
  return (
    <span className="team-person">
      <PixelAvatar seed={member.sessionId} size={avatarSize} />
      <span className="team-person-name">
        {t(`team.roles.${member.role}`)} {member.displayName}
      </span>
    </span>
  );
}
