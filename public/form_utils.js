// Helpers shared by the game form (game_form.js) and the review forms (show_game.js)

// Shows the error in red under the field
function showFieldError(input, message) {
    input.classList.remove('is-valid');
    input.classList.add('is-invalid');
    input.parentElement.querySelector('.invalid-feedback').textContent = message;
}

// Marks the field as correct (green)
function showFieldOk(input) {
    input.classList.remove('is-invalid');
    input.classList.add('is-valid');
}

// Paints the result of a validation. Returns true if there is no error
function paintField(input, message) {
    message ? showFieldError(input, message) : showFieldOk(input);
    return !message;
}

// Returns the error message for a date, or '' if it is valid
function validateDateValue(value) {
    return (!value || Number.isNaN(Date.parse(value))) ? 'La fecha no es válida.' : '';
}

// Returns the error message for an image file, or '' if it is valid (no file is accepted too)
function validateImageFile(file) {
    return (!file || file.type.startsWith('image/')) ? '' : 'El archivo debe ser una imagen.';
}

// Opens the Bootstrap error dialog with the list of errors
function showServerErrors(messages, title = 'Ha ocurrido un error') {
    document.getElementById('error-modal-title').textContent = title;
    const list = document.getElementById('error-modal-list');

    list.innerHTML = '';
    for (const message of messages) {
        const item = document.createElement('li');
        item.textContent = message;
        list.appendChild(item);
    }

    bootstrap.Modal.getOrCreateInstance(document.getElementById('error-modal')).show();
}

// Sends a form with AJAX. Returns the response and its JSON data
async function sendFormWithAjax(form) {
    const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'X-Requested-With': 'fetch' },
        body: new FormData(form)
    });
    const data = await response.json();
    return { response, data };
}