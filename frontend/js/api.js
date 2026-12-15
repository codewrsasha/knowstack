const API_URL = "http://localhost:3000/api/notes";

// Получение всех заметок или по поиску
async function getNotes(search = '') {
    const params = new URLSearchParams({
        search: search
    });
    const response = await fetch(`${API_URL}?${params}`);
    return await response.json();
}

// Создание заметки
async function createNote(note) {
    const response = await fetch(`${API_URL}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(note)
    });
    return await response.json();
}

// Редактирование заметки
async function updateNote(id, note) {
    const response = await fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(note)
    });
    return await response.json();
}

// Удаление заметки
async function deleteNote(id) {
    const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE"
    });
    return await response.json();
}