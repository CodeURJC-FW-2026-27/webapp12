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


// Abre el cuadro de diálogo de Bootstrap con la lista de errores del servidor
function showServerErrors(messages) {
    const modalElement = document.getElementById('error-modal');
    const list = document.getElementById('error-modal-list');

    list.innerHTML = '';
    for (const message of messages) {
        const item = document.createElement('li');
        item.textContent = message;
        list.appendChild(item);
    }

    bootstrap.Modal.getOrCreateInstance(modalElement).show();
}

// Envía el formulario con fetch
async function sendForm() {
    setSending(true);

    try {
        const response = await fetch(form.action, {
            method: 'POST',
            headers: { 'X-Requested-With': 'fetch' },
            body: new FormData(form)
        });
        const data = await response.json();

        if (response.ok && data.redirect) {
            window.location.href = data.redirect;   // éxito: vamos a la página del juego
            return;
        }
        showServerErrors(data.errors || ['Ha ocurrido un error en el servidor. Inténtalo de nuevo.']);
        } catch (error) {
        showServerErrors(['No se ha podido conectar con el servidor. Inténtalo de nuevo.']);
    }   finally {
        setSending(false);
    }

    setSending(false);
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