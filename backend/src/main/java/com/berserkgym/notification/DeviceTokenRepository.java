package com.berserkgym.notification;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DeviceTokenRepository extends JpaRepository<DeviceToken, Long> {

    Optional<DeviceToken> findByToken(String token);

    Optional<DeviceToken> findByWebPushEndpoint(String webPushEndpoint);

    List<DeviceToken> findByUserId(Long userId);

    List<DeviceToken> findByUserIdAndPlatformIn(Long userId, Collection<String> platforms);

    boolean existsByUserId(Long userId);

    boolean existsByUserIdAndPlatformIn(Long userId, Collection<String> platforms);

    int deleteByUserIdAndToken(Long userId, String token);

    int deleteByUserIdAndWebPushEndpoint(Long userId, String webPushEndpoint);

    @Modifying
    @Query("delete from DeviceToken d where d.token in :tokens")
    int deleteByTokenIn(@Param("tokens") Collection<String> tokens);

    @Modifying
    @Query("delete from DeviceToken d where d.webPushEndpoint in :endpoints")
    int deleteByWebPushEndpointIn(@Param("endpoints") Collection<String> endpoints);
}
