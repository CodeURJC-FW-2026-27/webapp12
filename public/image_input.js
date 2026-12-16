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

        // Needed so the browser allows dropping here
    dropArea.addEventListener('dragover', (event) => {
        event.preventDefault();
        dropArea.classList.add('border-primary');
    });

    dropArea.addEventListener('dragleave', () => {
        dropArea.classList.remove('border-primary');
    });

    dropArea.addEventListener('drop', (event) => {
        event.preventDefault(); // Stops the browser from opening the file
        dropArea.classList.remove('border-primary');

        const file = event.dataTransfer.files[0];
        if (!file) return;

        // Put the dropped file in the input, so it is sent with the form
        const transfer = new DataTransfer();
        transfer.items.add(file);
        input.files = transfer.files;
        input.dispatchEvent(new Event('change'));
    });
}

document.querySelectorAll('.image-drop').forEach(setupImageInput);