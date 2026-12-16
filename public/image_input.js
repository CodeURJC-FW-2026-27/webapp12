// Preview and removal behaviour for one image drop area
function setupImageInput(dropArea) {
    const input = dropArea.querySelector('input[type="file"]');
    const preview = dropArea.querySelector('.image-preview');
    const removeButton = dropArea.querySelector('.image-remove');
    const removeFlag = dropArea.querySelector('input[name="removeImage"]');

    function showPreview(source) {
        preview.src = source;
        preview.classList.remove('d-none');
        removeButton.classList.remove('d-none');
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
        if (file && file.type.startsWith('image/')) {
            showPreview(URL.createObjectURL(file));
            removeFlag.value = 'false';
        } else if (preview.dataset.current && removeFlag.value === 'false') {
            showPreview(preview.dataset.current);
        } else {
            hidePreview();
        }
    });

    removeButton.addEventListener('click', () => {
       input.value = '';
        hidePreview();
        removeFlag.value = 'true';
    });
}

document.querySelectorAll('.image-drop').forEach(setupImageInput);