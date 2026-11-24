package com.berserkgym.gamification;

import com.berserkgym.exercise.Exercise.LiftKey;
import com.berserkgym.user.StrengthReferenceSex;
import java.io.IOException;
import java.time.LocalDate;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

@Component
public class StrengthStandards {

    private static final String REFERENCE_FILE = "data/openpowerlifting-strength-reference.json";
    private static final int MIN_BODYWEIGHT_KG = 30;
    private static final int MAX_OPEN_BODYWEIGHT_BUCKET_KG = 150;

    public record Benchmark(List<Double> percentileThresholdsKg, int sampleSize, String ageBand, int bodyweightFromKg) {}

    private record CohortKey(StrengthReferenceSex sex, String ageBand, int bodyweightFromKg) {}

    private record Dataset(String updated, String revision, List<Integer> percentiles, int minimumSampleSize,
                           List<CohortRow> rows) {}

    private record CohortRow(String sex, String ageBand, int bodyweightFromKg, int sampleSize,
                             Map<String, List<Double>> thresholdsKg) {}

    private final Map<CohortKey, Map<LiftKey, Benchmark>> benchmarks;

    public StrengthStandards(JsonMapper objectMapper) {
        try (var input = new ClassPathResource(REFERENCE_FILE).getInputStream()) {
            Dataset dataset = objectMapper.readValue(input, Dataset.class);
            benchmarks = loadBenchmarks(dataset);
        } catch (IOException e) {
            throw new IllegalStateException("No se pudo cargar la referencia OpenPowerlifting para rangos de fuerza", e);
        }
    }

    public Optional<Benchmark> find(StrengthReferenceSex sex, Integer birthYear, double bodyweightKg,
                                    LiftKey lift, LocalDate today) {
        if (sex == null || birthYear == null || birthYear > today.getYear() || bodyweightKg < MIN_BODYWEIGHT_KG) {
            return Optional.empty();
        }
        String band = ageBand(today.getYear() - birthYear);
        if (band == null) {
            return Optional.empty();
        }
        int bodyweightBucket = Math.min(MAX_OPEN_BODYWEIGHT_BUCKET_KG,
                (int) Math.floor(bodyweightKg / 10) * 10);
        return Optional.ofNullable(benchmarks.getOrDefault(new CohortKey(sex, band, bodyweightBucket), Map.of()).get(lift));
    }

    public Optional<String> category(StrengthReferenceSex sex, Integer birthYear, double bodyweightKg, LocalDate today) {
        if (sex == null || birthYear == null || birthYear > today.getYear() || bodyweightKg < MIN_BODYWEIGHT_KG) {
            return Optional.empty();
        }
        String band = ageBand(today.getYear() - birthYear);
        if (band == null) return Optional.empty();
        int bodyweightBucket = Math.min(MAX_OPEN_BODYWEIGHT_BUCKET_KG,
                (int) Math.floor(bodyweightKg / 10) * 10);
        String weightRange = bodyweightBucket >= MAX_OPEN_BODYWEIGHT_BUCKET_KG
                ? "150+ kg" : bodyweightBucket + "–" + (bodyweightBucket + 9) + " kg";
        String sexLabel = sex == StrengthReferenceSex.M ? "Masculino" : "Femenino";
        return Optional.of(sexLabel + " · " + band + " años · " + weightRange);
    }

    static String ageBand(int age) {
        if (age < 18) return null;
        if (age < 40) return "18-39";
        if (age < 50) return "40-49";
        if (age < 60) return "50-59";
        if (age < 70) return "60-69";
        return "70+";
    }

    private static Map<CohortKey, Map<LiftKey, Benchmark>> loadBenchmarks(Dataset dataset) {
        if (!List.of(20, 50, 80, 95).equals(dataset.percentiles())) {
            throw new IllegalStateException("La referencia debe contener los percentiles 20, 50, 80 y 95");
        }
        Map<CohortKey, Map<LiftKey, Benchmark>> loaded = new java.util.HashMap<>();
        for (CohortRow row : dataset.rows()) {
            if (row.sampleSize() < dataset.minimumSampleSize()) {
                continue;
            }
            StrengthReferenceSex sex = StrengthReferenceSex.valueOf(row.sex());
            CohortKey key = new CohortKey(sex, row.ageBand(), row.bodyweightFromKg());
            Map<LiftKey, Benchmark> liftBenchmarks = new EnumMap<>(LiftKey.class);
            for (LiftKey lift : LiftKey.values()) {
                List<Double> thresholds = row.thresholdsKg().get(lift.name());
                if (thresholds == null || thresholds.size() != 4
                        || thresholds.stream().anyMatch(value -> value == null || value <= 0)) {
                    throw new IllegalStateException("Referencia incompleta para " + lift + " en " + key);
                }
                for (int i = 1; i < thresholds.size(); i++) {
                    if (thresholds.get(i) < thresholds.get(i - 1)) {
                        throw new IllegalStateException("Percentiles desordenados para " + lift + " en " + key);
                    }
                }
                liftBenchmarks.put(lift, new Benchmark(List.copyOf(thresholds), row.sampleSize(), row.ageBand(),
                        row.bodyweightFromKg()));
            }
            if (loaded.putIfAbsent(key, Map.copyOf(liftBenchmarks)) != null) {
                throw new IllegalStateException("Cohorte OpenPowerlifting duplicada: " + key);
            }
        }
        if (loaded.isEmpty()) {
            throw new IllegalStateException("La referencia OpenPowerlifting no contiene cohortes válidas");
        }
        return Map.copyOf(loaded);
    }
}
