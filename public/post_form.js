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

// ---------- Validación de cada campo ----------
// Cada función devuelve el mensaje de error, o '' si el campo está bien

function validateTitle() {
    const title = form.Title.value.trim();
    if (!title) return 'El título es obligatorio.';
    if (!/^[A-ZÁÉÍÓÚÑ]/.test(title)) return 'El título debe empezar por mayúscula.';
    return '';
}

function validateCompany() {
    return form.company.value.trim() ? '' : 'La compañía es obligatoria.';
}

function validateDate() {
    const value = form.date.value;
    return (!value || Number.isNaN(Date.parse(value))) ? 'La fecha no es válida.' : '';
}

function validatePrice() {
    const raw = form.price.value.trim();
    const price = Number(raw);
    return (!raw || !Number.isFinite(price) || price < 0 || price > 1000)
        ? 'El precio debe ser un número entre 0 y 1000.' : '';
}

function validateDescription() {
    const length = form.description.value.trim().length;
    return (length < 20 || length > 500)
        ? 'La descripción debe tener entre 20 y 500 caracteres.' : '';
}

function validateImage() {
    const file = form.image.files[0];
    const isNewGame=form.action.endsWith('/post/new');   
    if(!file)return isNewGame?'La imagen es obligatoria.':'';
    return file.type.startsWith('image/') ? '' : 'El archivo debe ser una imagen.';
}
// Aplica un validador a un campo y pinta el resultado. Devuelve true si es válido

function check(input, validator) {
    const message = validator();
    message ? showFieldError(input, message) : showFieldOk(input);
    return !message;
}

// ---------- Al pulsar Save ----------
form.addEventListener('submit',async (event) => {
    event.preventDefault(); // Evita el envío por defecto para poder validar primero

    const results = [
        check(form.Title, validateTitle),
        check(form.company, validateCompany),
        check(form.date, validateDate),
        check(form.price, validatePrice),
        check(form.description, validateDescription)
    ];

    // Si algún campo falla, no se envía el formulario
    if (!results.every(Boolean)) {
        form.querySelector('.is-invalid')?.focus();
        return;
    }
    form.submit(); // Todos los campos son válidos, se envía el formulario
});

// ---------- Validación mientras el usuario escribe ----------
form.Title.addEventListener('blur', checkTitle);)
form.Title.addEventListener('input', () => {
    if (form.Title.classList.contains('is-invalid')) checkTitle();
});
form.company.addEventListener('input', () => check(form.company, validateCompany));
form.date.addEventListener('change', () => check(form.date, validateDate));
form.price.addEventListener('input', () => check(form.price, validatePrice));
form.description.addEventListener('input', () => check(form.description, validateDescription));