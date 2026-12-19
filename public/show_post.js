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
function setupReviewForm(form, onSuccess) {
    form.addEventListener('submit', async (event) => {
        event.preventDefault();   // we validate first
        if (await validateReviewForm(form)) {
            await sendReviewForm(form, onSuccess);   // every field is fine: send it with AJAX
        }
    });

    // Validation while the user types
    form.elements.source.addEventListener('blur', () => checkReviewSource(form));
    form.elements.score.addEventListener('input', () => checkReviewField(form, 'score'));
    form.elements.date.addEventListener('change', () => checkReviewField(form, 'date'));
    form.elements.text.addEventListener('input', () => checkReviewField(form, 'text'));
    form.elements.image.addEventListener('change', () => checkReviewField(form, 'image'));
}

// ---------- Review form: AJAX submit ----------

// Shows the spinner and blocks the Save button while waiting for the server
function setReviewSending(form, sending) {
    form.querySelector('button[type="submit"]').disabled = sending;
    form.querySelector('.review-spinner').classList.toggle('d-none', !sending);
    form.querySelector('.review-save-text').textContent = sending ? 'Saving...' : 'Save';
}

// Sends the form with fetch. If it works, calls onSuccess with the HTML of the review card
async function sendReviewForm(form, onSuccess) {
    setReviewSending(form, true);
    try {
        const response = await fetch(form.action, {
            method: 'POST',
            headers: { 'X-Requested-With': 'fetch' },
            body: new FormData(form)
        });
        const data = await response.json();

        if (response.ok && data.html) {
            onSuccess(data.html);
            return;
        }
        showServerErrors(data.errors || ['Ha ocurrido un error en el servidor.'], 'No se ha podido guardar la reseña');
    } catch (error) {
        showServerErrors(['No se ha podido conectar con el servidor.'], 'No se ha podido guardar la reseña');
    } finally {
        setReviewSending(form, false);
    }
}

// Empties the form and removes the green/red marks and the image preview
function resetReviewForm(form) {
    form.reset();
    form.querySelectorAll('.is-valid, .is-invalid').forEach(input => input.classList.remove('is-valid', 'is-invalid'));
    form.elements.removeImage.value = 'false';
    const preview = form.querySelector('.image-preview');
    preview.removeAttribute('src');
    preview.classList.add('d-none');
    form.querySelector('.image-remove').classList.add('d-none');
}

// Adds a new review card at the end of the list (and removes the "no reviews" text)
function addReviewToList(html) {
    document.getElementById('no-reviews')?.remove();
    document.getElementById('reviews-list').insertAdjacentHTML('beforeend', html);
}

// ---------- New review form ----------
const newReviewForm = document.querySelector('#new-review .review-form');
setupReviewForm(newReviewForm, (html) => {
    addReviewToList(html);
    resetReviewForm(newReviewForm);
});
// ---------- Edit a review in the detail page ----------

// Changes the card into the edit form. Cancel restores the card, Save replaces it with the updated one
function openReviewEditor(card, formHtml) {
    const body = card.querySelector('.card-body');
    const originalHtml = body.innerHTML;

    body.innerHTML = formHtml;
    const form = body.querySelector('.review-form');

    setupImageInput(form.querySelector('.image-drop'));   // preview, remove and drag (image_input.js)
    setupReviewForm(form, (html) => {
        card.outerHTML = html;   // success: the form becomes the normal card with the new data
    });

    form.querySelector('.review-cancel').addEventListener('click', () => {
        body.innerHTML = originalHtml;
        body.querySelector('.review-edit-button').disabled = false;   // the saved copy had it disabled
    });
}

// One listener for the whole list, so it also works for cards added or replaced with AJAX
document.getElementById('reviews-list').addEventListener('click', async (event) => {
    const editButton = event.target.closest('.review-edit-button');
    if (!editButton) return;

    editButton.disabled = true;
    try {
        const response = await fetch(editButton.dataset.url, { headers: { 'X-Requested-With': 'fetch' } });
        const data = await response.json();

        if (response.ok && data.html) {
            openReviewEditor(editButton.closest('.review-card'), data.html);
            return;
        }
        showServerErrors(data.errors || ['Ha ocurrido un error en el servidor.'], 'No se puede editar la reseña');
    } catch (error) {
        showServerErrors(['No se ha podido conectar con el servidor.'], 'No se puede editar la reseña');
    } finally {
        editButton.disabled = false;
    }
});
// ---------- Delete a review (AJAX) ----------

// Shows the spinner and blocks the button while waiting for the server
function setReviewDeleting(button, deleting) {
    button.disabled = deleting;
    button.querySelector('.review-delete-spinner').classList.toggle('d-none', !deleting);
    button.querySelector('.review-delete-text').textContent = deleting ? 'Deleting...' : 'Delete Review';
}

// Shows the "no reviews" text again when the last review is removed
function showNoReviewsIfEmpty() {
    if (document.querySelector('.review-card')) return;
    const text = document.createElement('p');
    text.id = 'no-reviews';
    text.className = 'text-muted';
    text.textContent = 'This game has no reviews yet.';
    document.getElementById('reviews-list').before(text);
}

// One listener for the whole list, so it also works for cards added or replaced with AJAX
document.getElementById('reviews-list').addEventListener('click', async (event) => {
    const deleteButton = event.target.closest('.review-delete-button');
    if (!deleteButton) return;

    setReviewDeleting(deleteButton, true);
    try {
        const response = await fetch(deleteButton.dataset.url, {
            method: 'POST',
            headers: { 'X-Requested-With': 'fetch' }
        });
        const data = await response.json().catch(() => ({}));   // por si el servidor no devuelve JSON

        if (response.ok) {
            deleteButton.closest('.review-card').remove();   // success: the card disappears
            showNoReviewsIfEmpty();
            return;
        }
        setReviewDeleting(deleteButton, false);
        showServerErrors(data.errors || ['Ha ocurrido un error en el servidor.'], 'No se ha podido borrar la reseña');
    } catch (error) {
        setReviewDeleting(deleteButton, false);
        showServerErrors(['No se ha podido conectar con el servidor.'], 'No se ha podido borrar la reseña');
    }
});