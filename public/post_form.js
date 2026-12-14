const form = document.getElementById('post-form');

// Muestra el error en rojo bajo el campo
function showFieldError(input, message) {
    input.classList.remove('is-valid');
    input.classList.add('is-invalid');
    input.parentElement.querySelector('.invalid-feedback').textContent = message;
}

// Marca el campo como correcto (verde)
function showFieldOk(input) {
    input.classList.remove('is-invalid');
    input.classList.add('is-valid');
}