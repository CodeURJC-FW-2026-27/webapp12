const form = document.getElementById('post-form');



// ---------- Validation of each field ----------
// Each function returns the error message, or '' if the field is valid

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
// Applies a validator to a field and displays the result. Returns true if valid.
function check(input, validator) {
    return paintField(input, validator());
}

// ---------- Duplicate title (AJAX) ----------

// ID of the game being edited (empty if it is a new one)
const currentId = form.dataset.id || '';

// Ask the server if another game with that title already exists
async function titleIsTaken(title) {
    const params = new URLSearchParams({ title, id: currentId });
    const response = await fetch('/post/check-title?' + params);
    const data = await response.json();
    return !data.available;
}

// Check the title: first the format and then, with AJAX, if it's a duplicate.
// Returns true if it's valid
async function checkTitle() {
    const input = form.Title;
    if (!check(input, validateTitle)) return false;

    try {
        if (await titleIsTaken(input.value.trim())) {
            showFieldError(input, 'Ya existe un juego con ese título.');
            return false;
        }
    } catch (error) {
        // If the query fails, we don't block the user: the server will check again when saving
        console.error('No se pudo comprobar el título', error);
    }
    return true;
}

// ---------- Send with AJAX ----------
const saveButton = document.getElementById('save-button');
const saveSpinner = document.getElementById('save-spinner');
const saveText = document.getElementById('save-text');

// Shows or hides the spinner and disables the button while waiting for the server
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

// ---------- When pressing Save ----------
form.addEventListener('submit',async (event) => {
    event.preventDefault(); // Avoid the default submission to be able to validate first

    const results = [
        await checkTitle(),
        check(form.company, validateCompany),
        check(form.date, validateDate),
        check(form.price, validatePrice),
        check(form.description, validateDescription),
        check(form.image, validateImage)
    ];

// If any field fails, the form is not submitted   
 if (!results.every(Boolean)) {
        form.querySelector('.is-invalid')?.focus();
        return;
    }
    await sendForm();   // All fields are valid: sent via AJAX});
});
// ---------- Validation while the user types ----------
form.Title.addEventListener('blur', checkTitle);
form.Title.addEventListener('input', () => {
    if (form.Title.classList.contains('is-invalid')) checkTitle();
});
form.company.addEventListener('input', () => check(form.company, validateCompany));
form.date.addEventListener('change', () => check(form.date, validateDate));
form.price.addEventListener('input', () => check(form.price, validatePrice));
form.description.addEventListener('input', () => check(form.description, validateDescription));
form.image.addEventListener('change', () => check(form.image, validateImage));