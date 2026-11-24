package com.berserkgym.user;

/** Representación pública mínima de un usuario (feed, rankings, retos...). */
public record UserSummary(Long id, String memberCode, String fullName, String nickname, String initials,
                          String avatarUrl, Role role, boolean athleteAccess) {

    public static UserSummary of(User u) {
        if (u == null) {
            return null;
        }
        return new UserSummary(u.getId(), u.getMemberCode(), u.getFullName(), u.getNickname(), u.initials(),
                u.getAvatarUrl(), u.getRole(), u.hasAthleteAccess());
    }
}
