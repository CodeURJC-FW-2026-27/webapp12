const form = document.getElementById('post-form');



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
    return validateDateValue(form.date.value);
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
    const isNewGame = form.action.endsWith('/post/new');

    if (!file) return isNewGame ? 'La imagen es obligatoria.' : '';
    return validateImageFile(file);
}
// Aplica un validador a un campo y pinta el resultado. Devuelve true si es válido

function check(input, validator) {
    return paintField(input, validator());
}

// ---------- Título duplicado (AJAX) ----------

// Id del juego que se está editando (vacío si es uno nuevo)
const currentId = form.dataset.id || '';

// Pregunta al servidor si ya existe otro juego con ese título
async function titleIsTaken(title) {
    const params = new URLSearchParams({ title, id: currentId });
    const response = await fetch('/post/check-title?' + params);
    const data = await response.json();
    return !data.available;
}

// Comprueba el título: primero el formato y luego, con AJAX, si está repetido.
// Devuelve true si es válido
async function checkTitle() {
    const input = form.Title;
    if (!check(input, validateTitle)) return false;

    try {
        if (await titleIsTaken(input.value.trim())) {
            showFieldError(input, 'Ya existe un juego con ese título.');
            return false;
        }
    } catch (error) {
        // Si falla la consulta no bloqueamos al usuario: el servidor lo vuelve a comprobar al guardar
        console.error('No se pudo comprobar el título', error);
    }
    return true;
}

// ---------- Envío con AJAX ----------
const saveButton = document.getElementById('save-button');
const saveSpinner = document.getElementById('save-spinner');
const saveText = document.getElementById('save-text');

// Muestra u oculta el spinner y bloquea el botón mientras se espera al servidor
function setSending(sending) {
    saveButton.disabled = sending;
    saveSpinner.classList.toggle('d-none', !sending);
    saveText.textContent = sending ? 'Saving...' : 'Save';
}



const SAVE_ERROR_TITLE = 'No se ha podido guardar el juego';

// Sends the form with AJAX
async function sendForm() {
    setSending(true);

    try {
        const { response, data } = await sendFormWithAjax(form);

        if (response.ok && data.redirect) {
            window.location.href = data.redirect;   // success: go to the game page
            return;
        }
        showServerErrors(data.errors || ['Ha ocurrido un error en el servidor. Inténtalo de nuevo.'], SAVE_ERROR_TITLE);
    } catch (error) {
        showServerErrors(['No se ha podido conectar con el servidor. Inténtalo de nuevo.'], SAVE_ERROR_TITLE);
    } finally {
        setSending(false);
    }
}

// ---------- Al pulsar Save ----------
form.addEventListener('submit',async (event) => {
    event.preventDefault(); // Evita el envío por defecto para poder validar primero

    const results = [
        await checkTitle(),
        check(form.company, validateCompany),
        check(form.date, validateDate),
        check(form.price, validatePrice),
        check(form.description, validateDescription),
        check(form.image, validateImage)
    ];

    // Si algún campo falla, no se envía el formulario
    if (!results.every(Boolean)) {
        form.querySelector('.is-invalid')?.focus();
        return;
    }
    await sendForm();   // Todos los campos son válidos: se envía con AJAX});
});
// ---------- Validación mientras el usuario escribe ----------
form.Title.addEventListener('blur', checkTitle);
form.Title.addEventListener('input', () => {
    if (form.Title.classList.contains('is-invalid')) checkTitle();
});
form.company.addEventListener('input', () => check(form.company, validateCompany));
form.date.addEventListener('change', () => check(form.date, validateDate));
form.price.addEventListener('input', () => check(form.price, validatePrice));
form.description.addEventListener('input', () => check(form.description, validateDescription));
form.image.addEventListener('change', () => check(form.image, validateImage));