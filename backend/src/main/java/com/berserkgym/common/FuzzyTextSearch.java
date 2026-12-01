package com.berserkgym.common;

import java.text.Normalizer;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;

public final class FuzzyTextSearch {

    private FuzzyTextSearch() {}

    public static boolean matches(String query, String... values) {
        if (query == null || query.isBlank()) return true;
        String normalizedQuery = normalize(query);
        if (normalizedQuery.isEmpty()) return false;

        List<String> queryTerms = Arrays.asList(normalizedQuery.split(" "));
        List<String> valueTerms = Arrays.stream(values)
                .filter(value -> value != null && !value.isBlank())
                .map(FuzzyTextSearch::normalize)
                .flatMap(value -> Arrays.stream(value.split(" ")))
                .toList();
        if (valueTerms.isEmpty()) return false;

        for (String term : queryTerms) {
            int maxDistance = maxDistance(term.length());
            boolean found = valueTerms.stream().anyMatch(value ->
                    value.contains(term) || distanceAtMost(term, value, maxDistance));
            if (!found) return false;
        }
        return true;
    }

    private static String normalize(String value) {
        if (value == null) return "";
        return Normalizer.normalize(value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", " ")
                .trim();
    }

    private static int maxDistance(int length) {
        if (length < 4) return 0;
        return length < 8 ? 1 : 2;
    }

    private static boolean distanceAtMost(String left, String right, int limit) {
        if (Math.abs(left.length() - right.length()) > limit) return false;
        int[][] distance = new int[left.length() + 1][right.length() + 1];
        for (int i = 0; i <= left.length(); i++) distance[i][0] = i;
        for (int j = 0; j <= right.length(); j++) distance[0][j] = j;

        for (int i = 1; i <= left.length(); i++) {
            for (int j = 1; j <= right.length(); j++) {
                int substitution = left.charAt(i - 1) == right.charAt(j - 1) ? 0 : 1;
                distance[i][j] = Math.min(
                        Math.min(distance[i - 1][j] + 1, distance[i][j - 1] + 1),
                        distance[i - 1][j - 1] + substitution);
                if (i > 1 && j > 1
                        && left.charAt(i - 1) == right.charAt(j - 2)
                        && left.charAt(i - 2) == right.charAt(j - 1)) {
                    distance[i][j] = Math.min(distance[i][j], distance[i - 2][j - 2] + 1);
                }
            }
        }
        return distance[left.length()][right.length()] <= limit;
    }
}
