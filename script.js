// Event Class
class Event {
    constructor(id, title, date, category, description, location) {
        this.id = id;
        this.title = title;
        this.date = new Date(date);
        this.category = category;
        this.description = description;
        this.location = location;
    }

    get formattedDate() {
        return this.date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }

    get day() {
        return this.date.getDate();
    }

    get monthShort() {
        return this.date.toLocaleDateString('en-US', { month: 'short' });
    }
}

// Mock Data Generator
const categories = ['Sports', 'Workshops', 'Guest Lectures', 'Arts'];
const locations = ['Main Auditorium', 'Sports Complex', 'Room 101', 'Green Grounds', 'Innovation Lab'];

const generateEvents = (count) => {
    const events = [];
    const now = new Date();

    for (let i = 1; i <= count; i++) {
        // Random date within next 3 months
        const date = new Date(now);
        date.setDate(now.getDate() + Math.floor(Math.random() * 90) - 10); // Some in past 10 days too

        const category = categories[Math.floor(Math.random() * categories.length)];

        events.push(new Event(
            i,
            `${category} Event: ${['Championship', 'Seminar', 'Gala', 'Meetup', 'Symposium'][Math.floor(Math.random() * 5)]} ${i}`,
            date,
            category,
            `Join us for this amazing ${category.toLowerCase()} event. This will be a great opportunity to learn, network, and grow. Typically includes speakers, activities, and refreshments. Don't miss out on what promises to be an enlightening experience for all students and faculty.`,
            locations[Math.floor(Math.random() * locations.length)]
        ));
    }
    // Sort by date initially
    return events.sort((a, b) => a.date - b.date);
};

// Application State
const state = {
    events: generateEvents(30),
    filteredEvents: [],
    filters: {
        category: 'all',
        date: 'all', // all, today, week, month, custom
        customStart: null,
        customEnd: null,
        search: ''
    },
    pagination: {
        currentPage: 1,
        itemsPerPage: 6
    }
};

// DOM Elements
const elements = {
    grid: document.getElementById('events-grid'),
    searchInput: document.getElementById('event-search'),
    categoryFilter: document.getElementById('category-filter'),
    dateFilter: document.getElementById('date-filter'),
    customDateInputs: document.getElementById('custom-date-inputs'),
    startDate: document.getElementById('start-date'),
    endDate: document.getElementById('end-date'),
    prevBtn: document.getElementById('prev-btn'),
    nextBtn: document.getElementById('next-btn'),
    pageInfo: document.getElementById('page-info'),
    noResults: document.getElementById('no-results'),
    modal: document.getElementById('event-modal'),
    closeModal: document.querySelector('.close-modal')
};

// Initialization
function init() {
    applyFilters();
    setupEventListeners();
}

// Event Listeners
function setupEventListeners() {
    // Search
    elements.searchInput.addEventListener('input', (e) => {
        state.filters.search = e.target.value.toLowerCase();
        state.pagination.currentPage = 1; // Reset to page 1 on filter change
        applyFilters();
    });

    // Category Filter
    elements.categoryFilter.addEventListener('change', (e) => {
        state.filters.category = e.target.value;
        state.pagination.currentPage = 1;
        applyFilters();
    });

    // Date Filter
    elements.dateFilter.addEventListener('change', (e) => {
        const val = e.target.value;
        state.filters.date = val;

        if (val === 'custom') {
            elements.customDateInputs.classList.remove('hidden');
        } else {
            elements.customDateInputs.classList.add('hidden');
            applyFilters();
        }
    });

    // Custom Date Range
    elements.startDate.addEventListener('change', updateCustomDate);
    elements.endDate.addEventListener('change', updateCustomDate);

    // Pagination
    elements.prevBtn.addEventListener('click', () => {
        if (state.pagination.currentPage > 1) {
            state.pagination.currentPage--;
            renderEvents();
            updatePaginationControls();
            window.scrollTo({ top: elements.grid.offsetTop - 100, behavior: 'smooth' });
        }
    });

    elements.nextBtn.addEventListener('click', () => {
        const totalPages = Math.ceil(state.filteredEvents.length / state.pagination.itemsPerPage);
        if (state.pagination.currentPage < totalPages) {
            state.pagination.currentPage++;
            renderEvents();
            updatePaginationControls();
            window.scrollTo({ top: elements.grid.offsetTop - 100, behavior: 'smooth' });
        }
    });

    // Modal Interaction
    elements.closeModal.addEventListener('click', closeModal);
    window.addEventListener('click', (e) => {
        if (e.target === elements.modal) closeModal();
    });
}

function updateCustomDate() {
    if (elements.startDate.value && elements.endDate.value) {
        state.filters.customStart = new Date(elements.startDate.value);
        state.filters.customEnd = new Date(elements.endDate.value);
        // Set end of day for the end date
        state.filters.customEnd.setHours(23, 59, 59, 999);

        state.pagination.currentPage = 1;
        applyFilters();
    }
}

// Logic
function applyFilters() {
    let filtered = state.events;

    // Search Filter
    if (state.filters.search) {
        filtered = filtered.filter(event =>
            event.title.toLowerCase().includes(state.filters.search) ||
            event.description.toLowerCase().includes(state.filters.search)
        );
    }

    // Category Filter
    if (state.filters.category !== 'all') {
        filtered = filtered.filter(event => event.category === state.filters.category);
    }

    // Date Filter
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (state.filters.date === 'today') {
        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);
        filtered = filtered.filter(event => event.date >= today && event.date < tomorrow);
    } else if (state.filters.date === 'week') {
        const nextWeek = new Date(today);
        nextWeek.setDate(today.getDate() + 7);
        filtered = filtered.filter(event => event.date >= today && event.date <= nextWeek);
    } else if (state.filters.date === 'month') {
        const nextMonth = new Date(today);
        nextMonth.setMonth(today.getMonth() + 1);
        filtered = filtered.filter(event => event.date >= today && event.date <= nextMonth);
    } else if (state.filters.date === 'custom' && state.filters.customStart && state.filters.customEnd) {
        filtered = filtered.filter(event =>
            event.date >= state.filters.customStart &&
            event.date <= state.filters.customEnd
        );
    }

    state.filteredEvents = filtered;
    renderEvents();
    updatePaginationControls();
}

function renderEvents() {
    const start = (state.pagination.currentPage - 1) * state.pagination.itemsPerPage;
    const end = start + state.pagination.itemsPerPage;
    const pageEvents = state.filteredEvents.slice(start, end);

    elements.grid.innerHTML = '';

    if (pageEvents.length === 0) {
        elements.noResults.classList.remove('hidden');
    } else {
        elements.noResults.classList.add('hidden');

        pageEvents.forEach((event, index) => {
            const card = document.createElement('article');
            card.className = 'event-card';
            // Stagger animation delay
            card.style.animationDelay = `${index * 0.1}s`;

            card.innerHTML = `
                <div class="card-header">
                    <span class="category-tag">${event.category}</span>
                    <div class="event-date">
                        <span class="date-day">${event.day}</span>
                        <span class="date-month">${event.monthShort}</span>
                    </div>
                </div>
                <div class="card-body">
                    <h3 class="event-title">${event.title}</h3>
                    <p class="event-description">${event.description}</p>
                    <button class="view-details-btn" onclick="openModal(${event.id})">
                        View Details <i class="fa-solid fa-arrow-right"></i>
                    </button>
                </div>
            `;
            elements.grid.appendChild(card);
        });
    }
}

function updatePaginationControls() {
    const totalPages = Math.ceil(state.filteredEvents.length / state.pagination.itemsPerPage);

    // Handle edge case where total pages is 0
    const displayPages = totalPages === 0 ? 1 : totalPages;

    elements.pageInfo.textContent = `Page ${state.pagination.currentPage} of ${displayPages}`;

    elements.prevBtn.disabled = state.pagination.currentPage === 1;
    elements.nextBtn.disabled = state.pagination.currentPage >= totalPages || totalPages === 0;
}

// Modal Functions
// Needs to be global to be accessed by inline onclick
window.openModal = function (id) {
    const event = state.events.find(e => e.id === id);
    if (!event) return;

    document.getElementById('modal-title').textContent = event.title;
    document.getElementById('modal-category').textContent = event.category;
    document.getElementById('modal-date').innerHTML = `<i class="fa-regular fa-calendar"></i> ${event.formattedDate}`;
    document.getElementById('modal-location').innerHTML = `<i class="fa-solid fa-location-dot"></i> ${event.location}`;
    document.getElementById('modal-description').textContent = event.description;

    elements.modal.classList.add('active');
};

function closeModal() {
    elements.modal.classList.remove('active');
}

// Start
document.addEventListener('DOMContentLoaded', init);
