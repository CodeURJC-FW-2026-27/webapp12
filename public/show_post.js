// ---------- Error dialog (shared by the whole detail page) ----------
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
// ---------- Delete the game (AJAX) ----------
const deleteModalElement = document.getElementById('delete-modal');
const confirmDeleteButton = document.getElementById('confirm-delete-button');
const deleteSpinner = document.getElementById('delete-spinner');
const deleteText = document.getElementById('delete-text');

// Shows the spinner and blocks the button while waiting for the server
function setDeleting(deleting) {
    confirmDeleteButton.disabled = deleting;
    deleteSpinner.classList.toggle('d-none', !deleting);
    deleteText.textContent = deleting ? 'Borrando...' : 'Sí, borrar';
}

// Closes the confirm dialog and, once it is closed, opens the error dialog
function showDeleteError(messages) {
    deleteModalElement.addEventListener('hidden.bs.modal',
        () => showServerErrors(messages, 'No se ha podido borrar el juego'), { once: true });
    bootstrap.Modal.getOrCreateInstance(deleteModalElement).hide();
}

confirmDeleteButton.addEventListener('click', async () => {
    setDeleting(true);
    try {
        const response = await fetch(confirmDeleteButton.dataset.url, {
            method: 'POST',
            headers: { 'X-Requested-With': 'fetch' }
        });
        const data = await response.json();

        if (response.ok && data.redirect) {
            window.location.href = data.redirect;   // success: go to the main page
            return;
        }
        showDeleteError(data.errors || ['Ha ocurrido un error en el servidor.']);
    } catch (error) {
        showDeleteError(['No se ha podido conectar con el servidor.']);
    } finally {
        setDeleting(false);
    }
}); 
// ---------- Review form: validation (Bootstrap + JavaScript + AJAX) ----------
const MIN_REVIEW_TEXT = 10;
const MAX_REVIEW_TEXT = 1000;

// Shows the error in red under the field
function showReviewFieldError(input, message) {
    input.classList.remove('is-valid');
    input.classList.add('is-invalid');
    input.parentElement.querySelector('.invalid-feedback').textContent = message;
}

// Marks the field as correct (green)
function showReviewFieldOk(input) {
    input.classList.remove('is-invalid');
    input.classList.add('is-valid');
}

// Each validator returns the error message, or '' if the field is fine
const reviewValidators = {
    score(form) {
        const raw = form.elements.score.value.trim();
        const score = Number(raw);
        return (!raw || !Number.isInteger(score) || score < 1 || score > 100)
            ? 'La puntuación debe ser un número entero entre 1 y 100.' : '';
    },
    source(form) {
        return form.elements.source.value.trim() ? '' : 'La fuente es obligatoria.';
    },
    date(form) {
        const value = form.elements.date.value;
        return (!value || Number.isNaN(Date.parse(value))) ? 'La fecha no es válida.' : '';
    },
    text(form) {
        const length = form.elements.text.value.trim().length;
        return (length < MIN_REVIEW_TEXT || length > MAX_REVIEW_TEXT)
            ? 'El texto debe tener entre ' + MIN_REVIEW_TEXT + ' y ' + MAX_REVIEW_TEXT + ' caracteres.' : '';
    },
    image(form) {
        const file = form.elements.image.files[0];
        return (!file || file.type.startsWith('image/')) ? '' : 'El archivo debe ser una imagen.';
    }
};

// Applies one validator to one field and paints the result. Returns true if it is valid
function checkReviewField(form, name) {
    const message = reviewValidators[name](form);
    const input = form.elements[name];
    message ? showReviewFieldError(input, message) : showReviewFieldOk(input);
    return !message;
}

// Checks the source: first that it is not empty and then, with AJAX, that it is not repeated
async function checkReviewSource(form) {
    const input = form.elements.source;
    if (!checkReviewField(form, 'source')) return false;

    try {
        const params = new URLSearchParams({ source: input.value.trim(), reviewId: form.dataset.reviewId || '' });
        const response = await fetch(form.dataset.checkUrl + '?' + params);
        const data = await response.json();
        if (!data.available) {
            showReviewFieldError(input, 'Este juego ya tiene una reseña de esa fuente.');
            return false;
        }
    } catch (error) {
        // If the check fails we do not block the user: the server checks it again when saving
        console.error('No se pudo comprobar la fuente', error);
    }
    return true;
}

// Validates the whole form. Returns true if every field is fine
async function validateReviewForm(form) {
    const results = [
        await checkReviewSource(form),
        checkReviewField(form, 'score'),
        checkReviewField(form, 'date'),
        checkReviewField(form, 'text'),
        checkReviewField(form, 'image')
    ];
    if (!results.every(Boolean)) {
        form.querySelector('.is-invalid')?.focus();
        return false;
    }
    return true;
}

// Connects the validation to one review form
function setupReviewForm(form) {
    form.addEventListener('submit', async (event) => {
        event.preventDefault();   // we validate first
        if (await validateReviewForm(form)) {
            form.submit();        // TEMPORARY: in commit 5 this becomes the AJAX submit
        }
    });

    // Validation while the user types
    form.elements.source.addEventListener('blur', () => checkReviewSource(form));
    form.elements.score.addEventListener('input', () => checkReviewField(form, 'score'));
    form.elements.date.addEventListener('change', () => checkReviewField(form, 'date'));
    form.elements.text.addEventListener('input', () => checkReviewField(form, 'text'));
    form.elements.image.addEventListener('change', () => checkReviewField(form, 'image'));
}

document.querySelectorAll('.review-form').forEach(setupReviewForm);