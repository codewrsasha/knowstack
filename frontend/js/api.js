const API_URL = "http://localhost:3000/api";

// Получение всех заметок
async function getNotes() {
    const response = await fetch(`${API_URL}/notes`);

    if (!response.ok) {
        throw new Error("Ошибка получения заметок");
    }

    return await response.json();
}

// Создание заметки
async function createNote(note) {
    const response = await fetch(`${API_URL}/notes`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(note)
    });

    if (!response.ok) {
        throw new Error("Ошибка создания заметки");
    }

    return await response.json();
}

// Редактирование заметки
async function updateNote(id, note) {
    const response = await fetch(`${API_URL}/notes/${id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(note)
    });

    if (!response.ok) {
        throw new Error("Ошибка редактирования заметки");
    }

    return await response.json();
}

// Удаление заметки
async function deleteNote(id) {
    const response = await fetch(`${API_URL}/notes/${id}`, {
        method: "DELETE"
    });

    if (!response.ok) {
        throw new Error("Ошибка удаления заметки");
    }

    return await response.json();
}