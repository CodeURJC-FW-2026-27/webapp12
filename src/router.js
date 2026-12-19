import express from 'express';
import multer from 'multer';
import fs from 'node:fs/promises';

import * as board from './board.js';

const router = express.Router();
export default router;

const upload = multer({ dest: board.UPLOADS_FOLDER })
// Available genres for the form (value is what the form stores in the database)
const FORM_GENRES = [
    'Action', 'Adventure', 'Role-playing / RPG', 'Strategy',
    'Fighting', 'Simulation', 'Sport & Driving', 'Puzzle & Rhythm'
];

// Deletes an uploaded image from the uploads folder (does nothing if there is no filename)
async function removeUpload(filename) {

    if (filename) {
        await fs.rm(board.UPLOADS_FOLDER + '/' + filename, { force: true });
    }
}

// Shows the error page with a list of errors, a back button and a link to the next page
function showError(res, errors, backUrl, backText) {

    res.status(400).render('error', { errors, backUrl, backText });
}

// S
function showMessage(res, title, message, nextUrl, nextText) {

    res.render('message', { title, message, nextUrl, nextText });
}
// minimum and maximum length of the description field
const MIN_DESCRIPTION = 20;
const MAX_DESCRIPTION = 500;

// A date is valid if it is not empty and can be parsed
function isValidDate(date) {

    return Boolean(date) && !Number.isNaN(Date.parse(date));
}

// Checks the form data and returns a list of errors (empty if everything is fine)
async function validatePost(data,currentId = null) {

    const errors = [];
    const title = data.Title?.trim();
    const price = Number(data.price);
    const description = data.description?.trim();

    if (!title) {
        errors.push('El título es obligatorio.');
    } else {
        // The title must start with a capital letter
        if (!/^[A-ZÁÉÍÓÚÑ]/.test(title)) {
            errors.push('El título debe empezar por mayúscula.');
        }
        // The title cannot match another game's title
        const existing = await board.getPostByTitle(title);
        if (existing && existing._id.toString() !== currentId) {
            errors.push('Ya existe un juego con ese título.');
        }
    }

    if (!data.company?.trim()) {
        errors.push('La compañía es obligatoria.');
    }

        if (!isValidDate(data.date)) {
        errors.push('La fecha no es válida.');
    }

    if (!data.price?.trim() || !Number.isFinite(price) || price < 0 || price > 1000) {
        errors.push('El precio debe ser un número entre 0 y 1000.');
    }
        if (!description || description.length < MIN_DESCRIPTION || description.length > MAX_DESCRIPTION) {
        errors.push(`La descripción debe tener entre ${MIN_DESCRIPTION} y ${MAX_DESCRIPTION} caracteres.`);
    }

    return errors;
}
// Number of games shown on each page of the main page
const POSTS_PER_PAGE = 6;

// Genres offered as filter buttons (value is what the form stores in the database)
const GENRES = [
    { value: 'action', label: 'Action' },
    { value: 'adventure', label: 'Adventure' },
    { value: 'Role-playing / RPG', label: 'Role-playing / RPG' },
    { value: 'strategy', label: 'Strategy' },
    { value: 'Fighting', label: 'Fighting' },
    { value: 'simulation', label: 'Simulation' },
    { value: 'Sport & Driving', label: 'Sport & Driving' },
    { value: 'Puzzle & Rhythm', label: 'Puzzle & Rhythm' }
];

// Builds a main page URL keeping the current search and genre
function buildUrl({ search, genre, page }) {

    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (genre) params.set('genre', genre);
    if (page > 1) params.set('page', page);

    const query = params.toString();
    return query ? '/?' + query : '/';
}

// El cliente envía esta cabecera cuando envía el formulario mediante AJAX (fetch)
function isAjax(req) {

    return req.get('X-Requested-With') === 'fetch';
}
// Saves a game: serves both for creating (without id) and editing (with id)
async function savePost(req, res) {

    const id = req.params.id;
    const isEdit = Boolean(id);
    const formUrl = isEdit ? `/post/${id}/edit` : '/post/new';

    // We validate the data and, if there are errors, we delete the uploaded image (if any) and show the error page
    const errors = await validatePost(req.body, id);

    if (errors.length > 0) {
        await removeUpload(req.file?.filename);
        if (isAjax(req)) return res.status(400).json({ errors });
        return showError(res, errors, formUrl, 'Volver al formulario');
    }

    const { company, date, price, genre } = req.body;

    // Fields to save in the database (trimmed and converted to the correct type)
    const fields = {
        Title: req.body.Title.trim(),
        company: company.trim(),
        date: date.trim(),
        price: Number(price),
                description: req.body.description.trim(),
        ...(genre && { genre })
    };

    // Creating a new game
    if (!isEdit) {
        if (req.file) fields.imageFilename = req.file.filename;

        const result = await board.addPost(fields);
        if (isAjax(req)) return res.json({redirect: `/post/${result.insertedId}`});

        return showMessage(res, 'Juego creado', 'El juego ha sido creado correctamente.',
            `/post/${result.insertedId}`, 'Ver el juego');
    }

    // Editing an existing game
    const oldPost = await board.getPost(id);

    if (!oldPost) {
       await removeUpload(req.file?.filename);
return showError(res, ['El juego no existe.'], '/', 'Ir a la página principal');   
 }

        // A new image replaces the previous one; a removed image is deleted; otherwise it is kept
    if (req.file) {
        fields.imageFilename = req.file.filename;
        await removeUpload(oldPost.imageFilename);
    } else if (req.body.removeImage === 'true') {
        fields.imageFilename = null;
        await removeUpload(oldPost.imageFilename);
    }

    await board.updatePost(id, fields);
    if (isAjax(req)) return res.json({ redirect: `/post/${id}` });

    showMessage(res, 'Juego actualizado', 'El juego ha sido actualizado correctamente.',
        `/post/${id}`, 'Volver al juego');
}
router.get('/', async (req, res) => {

    // Query parameters are optional; ignore anything that is not plain text
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const genre = typeof req.query.genre === 'string' ? req.query.genre.trim() : '';

    const total = await board.countPosts({ search, genre });
    const totalPages = Math.max(1, Math.ceil(total / POSTS_PER_PAGE));

    // Keep the requested page inside the valid range
    const requested = parseInt(req.query.page, 10);
    const page = Number.isInteger(requested) ? Math.min(Math.max(requested, 1), totalPages) : 1;

    const posts = await board.getPostsPage({
        search,
        genre,
        skip: (page - 1) * POSTS_PER_PAGE,
        limit: POSTS_PER_PAGE
    });

    // One link per page, with the current one marked
    const pages = [];
    for (let number = 1; number <= totalPages; number++) {
        pages.push({
            number,
            url: buildUrl({ search, genre, page: number }),
            current: number === page
        });
    }

    // Genre buttons: changing the genre always goes back to page 1
    const genres = GENRES.map(g => ({
        label: g.label,
        url: buildUrl({ search, genre: g.value }),
        active: g.value.toLowerCase() === genre.toLowerCase()
    }));

    res.render('index', {
        posts,
        page,
        search,
        genre,
        genres,
        allGenresUrl: buildUrl({ search }),
        allGenresActive: !genre,
        filtered: Boolean(search || genre),
        pages,
        showPagination: totalPages > 1,
        hasPrevious: page > 1,
        previousUrl: buildUrl({ search, genre, page: page - 1 }),
        hasNext: page < totalPages,
        nextUrl: buildUrl({ search, genre, page: page + 1 })
    });
});

// AJAX check used by the form: tells if a title is free (id = game being edited, if any)
router.get('/post/check-title', async (req, res) => {

    const title = typeof req.query.title === 'string' ? req.query.title.trim() : '';
    const id = typeof req.query.id === 'string' ? req.query.id : '';

    const existing = title ? await board.getPostByTitle(title) : null;
    const available = !existing || existing._id.toString() === id;

    res.json({ available });
});

// new game form
router.get('/post/new', (req, res) => {

    renderForm(res, 'New Game', '/post/new', {}, '/');
});

// create a new game
router.post('/post/new', upload.single('image'), savePost);

router.get('/post/:id', async (req, res) => {

    let post = await board.getPost(req.params.id);
    const reviews = await board.getReviewsByPost(req.params.id);
    const detailUrl = `/post/${req.params.id}`;

    res.render('show_post', {
        post,
        reviews,
        reviewForm: reviewFormData(`${detailUrl}/review/new`, {}, detailUrl)
    });
});
// Edit form, filled with the current values of the game
router.get('/post/:id/edit', async (req, res) => {

    const post = await board.getPost(req.params.id);

    if (!post) {
        return showError(res, ['El juego no existe.'], '/', 'Ir a la página principal');
    }

    renderForm(res, 'Edit Game', `/post/${req.params.id}/edit`, post, `/post/${req.params.id}`);
});

// Save the edited game
router.post('/post/:id/edit', upload.single('image'), savePost);
router.post('/post/:id/delete', async (req, res) => {

    const post = await board.deletePost(req.params.id);

    // If the game does not exist, we return an error
    if (!post) {
        if (isAjax(req)) return res.status(404).json({ errors: ['El juego no existe.'] });
        return showError(res, ['El juego no existe.'], '/', 'Ir a la página principal');
    }

    // Delete the image of the game
    await removeUpload(post.imageFilename);

    // Delete its reviews and their images
    const oldReviews = await board.deleteReviewsByPost(req.params.id);
    for (const review of oldReviews) {
        await removeUpload(review.imageFilename);
    }

    // AJAX: we tell the browser where to go (main page)
    if (isAjax(req)) return res.json({ redirect: '/' });

    showMessage(res, 'Juego eliminado', 'El juego ha sido eliminado correctamente.', '/', 'Ir a la página principal');
});

// Renders the form for creating or editing a game, with the current values filled in
function renderForm(res, formTitle, action, post, cancelUrl) {

    const genres = FORM_GENRES.map(name => ({ name, selected: name === post.genre }));

    res.render('post_form', { formTitle, action, post, genres, cancelUrl, isEdit: Boolean(post._id) });
}

router.get('/post/:id/image', async (req, res) => {

    let post = await board.getPost(req.params.id);

    res.download(board.UPLOADS_FOLDER + '/' + post.imageFilename);

});

// ---------- Reviews (secondary entity of each game) ----------

// Data needed by the review form (new rview form and in-place edit form, both in the detail page)
function reviewFormData(action, review, cancelUrl) {

    return { action, review, cancelUrl, isEdit: Boolean(review._id) };
}


const MIN_REVIEW_TEXT = 10;
const MAX_REVIEW_TEXT = 1000;

// Checks the review data and returns a list of errors (empty if everything is fine)
async function validateReview(data, postId, currentId = null) {

    const errors = [];
    const score = Number(data.score);
    const source = data.source?.trim();
    const text = data.text?.trim();

    if (!data.score?.trim() || !Number.isInteger(score) || score < 1 || score > 100) {
        errors.push('La puntuación debe ser un número entero entre 1 y 100.');
    }

    if (!source) {
        errors.push('La fuente es obligatoria.');
    } else {
        // The source cannot match another review of the same game
        const existing = await board.getReviewBySource(postId, source);
        if (existing && existing._id.toString() !== currentId) {
            errors.push('Este juego ya tiene una reseña de esa fuente.');
        }
    }

    if (!text || text.length < MIN_REVIEW_TEXT || text.length > MAX_REVIEW_TEXT) {
        errors.push(`El texto debe tener entre ${MIN_REVIEW_TEXT} y ${MAX_REVIEW_TEXT} caracteres.`);
    }

    if (!isValidDate(data.date)) {
        errors.push('La fecha no es válida.');
    }

    return errors;
}
// Renders one review card (views/review_item.html) and sends it inside a JSON, for AJAX
function sendReviewHtml(res, review, postId) {

    res.render('review_item', { ...review, post: { _id: postId } }, (err, html) => {
        if (err) return res.status(500).json({ errors: ['No se ha podido mostrar la reseña.'] });
        res.json({ html });
    });
}
// Saves a review: serves both for creating (without reviewId) and editing (with reviewId)
async function saveReview(req, res) {

    const { id: postId, reviewId } = req.params;
    const isEdit = Boolean(reviewId);
    const detailUrl = '/post/' + postId;
    const formUrl = isEdit ? detailUrl + '/review/' + reviewId + '/edit' : detailUrl;

    const post = await board.getPost(postId);
    const oldReview = isEdit ? await board.getReview(reviewId) : null;

    // The game must exist and, when editing, the review must be for that game
    if (!post || (isEdit && oldReview?.postId.toString() !== postId)) {
        await removeUpload(req.file?.filename);
        if (isAjax(req)) return res.status(404).json({ errors: ['El juego o la reseña no existe.'] });
        return showError(res, ['El juego o la reseña no existe.'], '/', 'Ir a la página principal');
    }

    const errors = await validateReview(req.body, postId, reviewId);

    if (errors.length > 0) {
        await removeUpload(req.file?.filename);
        if (isAjax(req)) return res.status(400).json({ errors });
        return showError(res, errors, formUrl, 'Volver al formulario');
    }

    const fields = {
        score: Number(req.body.score),
        source: req.body.source.trim(),
        text: req.body.text.trim(),
        date: req.body.date.trim()
    };

    // A new image replaces the previous one; a removed image is deleted; otherwise it is kept
    if (req.file) {
        fields.imageFilename = req.file.filename;
        await removeUpload(oldReview?.imageFilename);
    } else if (req.body.removeImage === 'true') {
        fields.imageFilename = null;
        await removeUpload(oldReview?.imageFilename);
    }

    // Editing: AJAX gets the updated review as JSON
    if (isEdit) {
        await board.updateReview(reviewId, fields);
        if (isAjax(req)) return sendReviewHtml(res, { ...oldReview, ...fields }, postId);

        return showMessage(res, 'Reseña actualizada', 'La reseña ha sido actualizada correctamente.',
            detailUrl, 'Volver al juego');
    }

    // Creating: AJAX gets the new review (with its _id) as JSON
    const newReview = { ...fields, postId: post._id };
    const result = await board.addReview(newReview);
    if (isAjax(req)) return sendReviewHtml(res, { ...newReview, _id: result.insertedId }, postId);

    showMessage(res, 'Reseña creada', 'La reseña ha sido creada correctamente.', detailUrl, 'Volver al juego');
}

// Create a new review for the game
router.post('/post/:id/review/new', upload.single('image'), saveReview);
// AJAX check used by the review form: tells if a source is free for this game
// (reviewId = review being edited, if any)
router.get('/post/:id/review/check-source', async (req, res) => {

    const source = typeof req.query.source === 'string' ? req.query.source.trim() : '';
    const reviewId = typeof req.query.reviewId === 'string' ? req.query.reviewId : '';

    const existing = source ? await board.getReviewBySource(req.params.id, source) : null;
    const available = !existing || existing._id.toString() === reviewId;

    res.json({ available });
});

router.post('/post/:id/review/:reviewId/delete', async (req, res) => {

    const detailUrl = `/post/${req.params.id}`;
    const review = await board.deleteReview(req.params.reviewId);

    if (!review) {
        if (isAjax(req)) return res.status(404).json({ errors: ['La reseña no existe.'] });
        return showError(res, ['La reseña no existe.'], detailUrl, 'Volver al juego');
    }

    // If the review had an image, we also delete the file from uploads
    await removeUpload(review.imageFilename);

    if (isAjax(req)) return res.json({ ok: true });

    showMessage(res, 'Reseña eliminada', 'La reseña ha sido eliminada correctamente.', detailUrl, 'Volver al juego');
});

// Edit form, filled with the current values of the review
// Returns the edit form of a review (HTML inside a JSON), so the detail page can edit it in place
router.get('/post/:id/review/:reviewId/edit', async (req, res) => {

    const review = await board.getReview(req.params.reviewId);

    if (!review || review.postId.toString() !== req.params.id) {
        return res.status(404).json({ errors: ['La reseña no existe.'] });
    }

    const detailUrl = '/post/' + req.params.id;
    const action = detailUrl + '/review/' + review._id + '/edit';

    res.render('review_form', reviewFormData(action, review, detailUrl), (err, html) => {
        if (err) return res.status(500).json({ errors: ['No se ha podido cargar el formulario.'] });
        res.json({ html });
    });
});

// Save the edited review
router.post('/post/:id/review/:reviewId/edit', upload.single('image'), saveReview);

router.get('/post/:id/review/:reviewId/image', async (req, res) => {

    const review = await board.getReview(req.params.reviewId);

    if (!review?.imageFilename) {
        return showError(res, ['La reseña no tiene imagen.'], `/post/${req.params.id}`, 'Volver al juego');
    }

    res.download(board.UPLOADS_FOLDER + '/' + review.imageFilename);
});

// Devuelve las tarjetas de UNA página de juegos (para el botón "Load More")
router.get('/games', async (req, res) => {

    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const genre = typeof req.query.genre === 'string' ? req.query.genre.trim() : '';
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);

    const total = await board.countPosts({ search, genre });
    const posts = await board.getPostsPage({
        search,
        genre,
        skip: (page - 1) * POSTS_PER_PAGE,
        limit: POSTS_PER_PAGE
    });

    // Renderizamos games.html a texto (sin enviarlo) para meterlo en un JSON
    res.render('games', { posts }, (err, html) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ html, hasMore: page * POSTS_PER_PAGE < total });
    });
});