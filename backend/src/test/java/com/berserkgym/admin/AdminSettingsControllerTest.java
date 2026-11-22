package com.berserkgym.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.berserkgym.admin.AdminSettingsController.MessageDto;
import com.berserkgym.common.PageResponse;
import com.berserkgym.subscription.MembershipPricingRepository;
import com.berserkgym.user.UserRepository;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

class AdminSettingsControllerTest {

    @Test
    void filtersAndPaginatesMotivationalMessages() {
        MembershipPricingRepository pricing = mock(MembershipPricingRepository.class);
        UserRepository users = mock(UserRepository.class);
        MotivationalMessageRepository messages = mock(MotivationalMessageRepository.class);
        MotivationalMessageService motivationalMessages = mock(MotivationalMessageService.class);
        MotivationalMessage message = new MotivationalMessage();
        message.setId(11L);
        message.setText("La constancia vence");
        message.setActive(true);

        when(messages.findFiltered(eq(true), eq("fuerza"), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(message), PageRequest.of(1, 5), 11));

        AdminSettingsController controller = new AdminSettingsController(pricing, users, messages, motivationalMessages);
        PageResponse<MessageDto> result = controller.motivations(1, 5, true, "  fuerza  ");

        assertThat(result.items()).containsExactly(new MessageDto(11L, "La constancia vence", true));
        assertThat(result.page()).isEqualTo(1);
        assertThat(result.size()).isEqualTo(5);
        assertThat(result.totalItems()).isEqualTo(11);
        assertThat(result.hasNext()).isTrue();
        verify(messages).findFiltered(eq(true), eq("fuerza"), any(Pageable.class));
    }
}
