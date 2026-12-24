package vn.thithu9plus.common.web;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.validation.BeanPropertyBindingResult;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import vn.thithu9plus.common.response.ErrorResponse;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class GlobalExceptionHandlerTest {

    @Test
    void validationError_returns400WithFieldMessages() {
        BeanPropertyBindingResult result = new BeanPropertyBindingResult(new Object(), "registerRequest");
        result.addError(new FieldError("registerRequest", "password", "must not be blank"));
        MethodArgumentNotValidException ex = mock(MethodArgumentNotValidException.class);
        when(ex.getBindingResult()).thenReturn(result);

        var response = new GlobalExceptionHandler()
                .handleValidation(ex, new MockHttpServletRequest("POST", "/api/auth/register"));

        ErrorResponse body = response.getBody();
        assertEquals(400, response.getStatusCode().value());
        assertEquals("VALIDATION_ERROR", body.code());
        assertEquals("password: must not be blank", body.message());
    }
}
