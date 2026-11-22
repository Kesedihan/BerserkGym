package com.berserkgym.user;

public final class Initials {

    private Initials() {}

    /** "Marcos R." -> "MR", "Alex Berserk" -> "AB", "Atlas" -> "AT". */
    public static String of(String name) {
        if (name == null || name.isBlank()) {
            return "?";
        }
        String[] parts = name.trim().replaceAll("[^\\p{L}\\p{N} ]", " ").trim().split("\\s+");
        if (parts.length >= 2) {
            return (first(parts[0]) + first(parts[1])).toUpperCase();
        }
        String p = parts[0];
        return (p.length() >= 2 ? p.substring(0, 2) : p).toUpperCase();
    }

    private static String first(String s) {
        return s.isEmpty() ? "" : s.substring(0, 1);
    }
}
