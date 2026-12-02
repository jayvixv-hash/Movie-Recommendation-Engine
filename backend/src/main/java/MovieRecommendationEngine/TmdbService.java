
package MovieRecommendationEngine;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

@Service
public class TmdbService {

    @Value("${app.tmdb.access-token}")
    private String accessToken;

    private final ObjectMapper objectMapper = new ObjectMapper();

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    private JsonNode searchMovie(String title) throws Exception {

        String cleanTitle = title.replaceAll("\\s*\\(\\d{4}\\)$", "").trim();

        String encodedTitle = URLEncoder.encode(
                cleanTitle, StandardCharsets.UTF_8
        );

        String url = "https://api.themoviedb.org/3/search/movie"
                + "?query=" + encodedTitle
                + "&include_adult=false"
                + "&language=en-US"
                + "&page=1";

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .timeout(Duration.ofSeconds(20))
                .header("Authorization", "Bearer " + accessToken)
                .header("accept", "application/json")
                .GET()
                .build();

        HttpResponse<String> response = httpClient.send(
                request,
                HttpResponse.BodyHandlers.ofString()
        );

        if (response.statusCode() != 200) {
            throw new RuntimeException("TMDB error: " + response.statusCode());
        }

        JsonNode results = objectMapper
                .readTree(response.body())
                .path("results");

        if (!results.isArray() || results.isEmpty()) {
            return null;
        }

        return results.get(0);
    }

    public String getPosterUrl(String title, String releaseDate) {

        try {
            if (accessToken == null || accessToken.isBlank()) {
                return null;
            }

            JsonNode movie = searchMovie(title);

            if (movie == null) {
                return null;
            }

            String posterPath = movie.path("poster_path").asText("");

            if (posterPath.isEmpty()) {
                return null;
            }

            return "https://image.tmdb.org/t/p/w500" + posterPath;

        } catch (Exception e) {
            System.out.println("TMDB Poster ERROR: " + e);
            return null;
        }
    }

    public JsonNode getMovieDetails(String title) {

        try {
            if (accessToken == null || accessToken.isBlank()) {
                return null;
            }

            JsonNode movie = searchMovie(title);

            if (movie == null) {
                return null;
            }

            String movieId = movie.path("id").asText();

            String url = "https://api.themoviedb.org/3/movie/"
                    + movieId + "?language=en-US";

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(20))
                    .header("Authorization", "Bearer " + accessToken)
                    .header("accept", "application/json")
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(
                    request,
                    HttpResponse.BodyHandlers.ofString()
            );

            if (response.statusCode() != 200) {
                throw new RuntimeException("TMDB details error: " + response.statusCode());
            }

            return objectMapper.readTree(response.body());

        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            System.out.println("TMDB details request interrupted.");
            return null;

        } catch (Exception e) {
            System.out.println("TMDB Details ERROR: " + e);
            return null;
        }
    }
}
