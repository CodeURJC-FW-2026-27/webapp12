// Preview and removal behaviour for one image drop area
function setupImageInput(dropArea) {
    const input = dropArea.querySelector('input[type="file"]');
    const preview = dropArea.querySelector('.image-preview');
    const removeButton = dropArea.querySelector('.image-remove');
    const removeFlag = dropArea.querySelector('input[name="removeImage"]');

    function showPreview(source) {
        // TODO 1: put the source in the preview and make the image and button visible
    }

    function hidePreview() {
        preview.removeAttribute('src');
        preview.classList.add('d-none');
        removeButton.classList.add('d-none');
    }

    // When editing, show the image the element already has
    if (preview.dataset.current) showPreview(preview.dataset.current);

    input.addEventListener('change', () => {
        const file = input.files[0];
        // TODO 2: if there is an image file, preview it and set removeFlag to 'false'
    });

    removeButton.addEventListener('click', () => {
        // TODO 3: empty the input, hide the preview and set removeFlag to 'true'
    });
}

document.querySelectorAll('.image-drop').forEach(setupImageInput);