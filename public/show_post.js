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