
package MovieRecommendationEngine;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface MovieRepository extends JpaRepository<Movie, Integer> {

    @Query(value = """
        SELECT
            m.movie_id AS movieId,
            m.title AS title,
            r.predicted_rating AS predictedRating
        FROM recommendations r
        JOIN movies m
            ON r.movie_id = m.movie_id
        WHERE r.user_id = :userId
        ORDER BY r.predicted_rating DESC, r.recommendation_id ASC
        """, nativeQuery = true)
    List<RecommendationView> findRecommendationsByUserId(
        @Param("userId") Integer userId
    );
}
