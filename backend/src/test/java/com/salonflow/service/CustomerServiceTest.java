package com.salonflow.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.salonflow.dto.ApiDtos.CreateWalkInCustomerRequest;
import com.salonflow.entity.CustomerEntity;
import com.salonflow.repository.CustomerRepository;
import com.salonflow.security.SecurityContextHelper;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class CustomerServiceTest {

    @Test
    void createsWalkInCustomerWithoutSyntheticEmail() {
        CustomerRepository repository = org.mockito.Mockito.mock(CustomerRepository.class);
        SecurityContextHelper security = org.mockito.Mockito.mock(SecurityContextHelper.class);
        when(repository.save(any(CustomerEntity.class))).thenAnswer(invocation -> invocation.getArgument(0));
        CustomerService service = new CustomerService(repository, security);

        var dto = service.createWalkInCustomer(
            new CreateWalkInCustomerRequest("Amina W.", "+254700000000", null, null, null)
        );

        ArgumentCaptor<CustomerEntity> captor = ArgumentCaptor.forClass(CustomerEntity.class);
        verify(repository).save(captor.capture());
        CustomerEntity saved = captor.getValue();
        assertEquals("Amina W.", saved.getFullName());
        assertEquals("Registered via walk-in desk.", saved.getInternalNotes());
        assertTrue(saved.isWalkInOnly());
        assertEquals(saved.getId(), dto.id());
    }
}
