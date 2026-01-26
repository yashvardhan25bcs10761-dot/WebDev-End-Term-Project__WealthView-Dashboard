//  State Management
let transactions = [];
let budget = 0;
let currentTransactionType = 'expense';
let currentFilter = 'all';
let currentSort = 'date-desc';
let darkMode = false;

// Category Icons 
const categoryIcons = {
    food: '🍔',
    transport: '🚗',
    shopping: '🛍️',
    bills: '💡',
    entertainment: '🎬',
    health: '🏥',
    education: '📚',
    other: '📦',
    salary: '💼',
    freelance: '💻',
    investment: '📈',
    gift: '🎁',
    'other-income': '💰'
};

// Initialize Application
function init() {
    loadFromLocalStorage();
    setupEventListeners();
    updateCurrentDate();
    setTodayDate();
    updateDashboard();
    applyTheme();
}

// Event Listeners Setup
function setupEventListeners() {
    // Type toggle buttons
    const typeBtns = document.querySelectorAll('.type-btn');
    typeBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            typeBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            currentTransactionType = this.dataset.type;
            toggleCategoryOptions();
        });
    });

    // Form submission
    const form = document.getElementById('transactionForm');
    form.addEventListener('submit', handleFormSubmit);
}

// Toggle Category Options based on Transaction Type
function toggleCategoryOptions() {
    const expenseCategories = document.getElementById('expenseCategories');
    const incomeCategories = document.getElementById('incomeCategories');
    const categorySelect = document.getElementById('category');

    if (currentTransactionType === 'expense') {
        expenseCategories.style.display = 'block';
        incomeCategories.style.display = 'none';
    } else {
        expenseCategories.style.display = 'none';
        incomeCategories.style.display = 'block';
    }
    
    categorySelect.value = '';
}

// Update Current Date Display
function updateCurrentDate() {
    const dateElement = document.getElementById('currentDate');
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    dateElement.textContent = now.toLocaleDateString('en-US', options);
}

// Set Today's Date as Default
function setTodayDate() {
    const dateInput = document.getElementById('date');
    const today = new Date().toISOString().split('T')[0];
    dateInput.value = today;
    dateInput.max = today; // Prevent future dates
}

// Handle Form Submission
function handleFormSubmit(e) {
    e.preventDefault();

    const description = document.getElementById('description').value.trim();
    const amount = parseFloat(document.getElementById('amount').value);
    const category = document.getElementById('category').value;
    const date = document.getElementById('date').value;

    if (!description || !amount || !category || !date) {
        alert('Please fill all fields!');
        return;
    }

    const transaction = {
        id: Date.now(),
        type: currentTransactionType,
        description: description,
        amount: amount,
        category: category,
        date: date,
        timestamp: new Date().getTime()
    };

    transactions.push(transaction);
    saveToLocalStorage();
    updateDashboard();
    
    // Reset form
    document.getElementById('transactionForm').reset();
    setTodayDate();
    
    // Show success feedback
    showFeedback('Transaction added successfully!', 'success');
}

// Show Feedback Message
function showFeedback(message, type) {
    // Create feedback element
    const feedback = document.createElement('div');
    feedback.textContent = message;
    feedback.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 25px;
        background: ${type === 'success' ? '#28a745' : '#dc3545'};
        color: white;
        border-radius: 8px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.3);
        z-index: 1000;
        animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(feedback);
    
    setTimeout(() => {
        feedback.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => feedback.remove(), 300);
    }, 2000);
}

// Update Entire Dashboard
function updateDashboard() {
    updateSummaryStats();
    updateBudgetDisplay();
    updateCategoryChart();
    renderTransactions();
}

// Calculate and Update Summary Statistics
function updateSummaryStats() {
    const income = transactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);
    
    const expense = transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);
    
    const balance = income - expense;

    document.getElementById('totalIncome').textContent = formatCurrency(income);
    document.getElementById('totalExpense').textContent = formatCurrency(expense);
    document.getElementById('currentBalance').textContent = formatCurrency(balance);
}

// Format Currency
function formatCurrency(amount) {
    return '₹' + amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// Set Budget
function setBudget() {
    const budgetInput = document.getElementById('budgetAmount');
    const budgetValue = parseFloat(budgetInput.value);

    if (!budgetValue || budgetValue <= 0) {
        alert('Please enter a valid budget amount!');
        return;
    }

    budget = budgetValue;
    saveToLocalStorage();
    updateBudgetDisplay();
    budgetInput.value = '';
    showFeedback('Budget set successfully!', 'success');
}

// Update Budget Display
function updateBudgetDisplay() {
    if (budget === 0) {
        document.getElementById('budgetDisplay').style.display = 'none';
        return;
    }

    const budgetDisplay = document.getElementById('budgetDisplay');
    budgetDisplay.style.display = 'block';

    const totalExpense = transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);

    const remaining = budget - totalExpense;
    const percentage = (totalExpense / budget) * 100;

    document.getElementById('budgetValue').textContent = formatCurrency(budget);
    document.getElementById('budgetRemaining').textContent = formatCurrency(remaining);

    const progressBar = document.getElementById('budgetProgress');
    progressBar.style.width = Math.min(percentage, 100) + '%';
    progressBar.textContent = percentage.toFixed(1) + '%';

    // Update progress bar color based on percentage
    progressBar.classList.remove('warning', 'danger');
    if (percentage > 90) {
        progressBar.classList.add('danger');
    } else if (percentage > 70) {
        progressBar.classList.add('warning');
    }

    // Update status message
    const statusElement = document.getElementById('budgetStatus');
    if (remaining > 0) {
        statusElement.textContent = `You have ${formatCurrency(remaining)} left to spend this month.`;
        statusElement.style.color = '#28a745';
    } else {
        statusElement.textContent = `You have exceeded your budget by ${formatCurrency(Math.abs(remaining))}!`;
        statusElement.style.color = '#dc3545';
    }
}

// Update Category Chart
function updateCategoryChart() {
    const chartContainer = document.getElementById('categoryChart');
    const expenses = transactions.filter(t => t.type === 'expense');

    if (expenses.length === 0) {
        chartContainer.innerHTML = '<p class="no-data">No expense data yet. Add transactions to see breakdown.</p>';
        return;
    }

    // Calculate category totals
    const categoryTotals = {};
    expenses.forEach(transaction => {
        if (!categoryTotals[transaction.category]) {
            categoryTotals[transaction.category] = 0;
        }
        categoryTotals[transaction.category] += transaction.amount;
    });

    // Get total expense for percentage calculation
    const totalExpense = Object.values(categoryTotals).reduce((sum, amount) => sum + amount, 0);

    // Sort categories by amount (descending)
    const sortedCategories = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);

    // Generate chart HTML
    chartContainer.innerHTML = sortedCategories.map(([category, amount]) => {
        const percentage = (amount / totalExpense) * 100;
        const categoryName = getCategoryName(category);
        
        return `
            <div class="category-bar">
                <div class="category-label">${categoryIcons[category] || '📦'} ${categoryName}</div>
                <div class="category-bar-fill">
                    <div class="category-bar-value" style="width: ${percentage}%">
                        ${percentage.toFixed(1)}%
                    </div>
                </div>
                <div class="category-amount">${formatCurrency(amount)}</div>
            </div>
        `;
    }).join('');
}

// Get Category Display Name
function getCategoryName(category) {
    const names = {
        food: 'Food & Dining',
        transport: 'Transportation',
        shopping: 'Shopping',
        bills: 'Bills & Utilities',
        entertainment: 'Entertainment',
        health: 'Healthcare',
        education: 'Education',
        other: 'Other',
        salary: 'Salary',
        freelance: 'Freelance',
        investment: 'Investment',
        gift: 'Gift',
        'other-income': 'Other Income'
    };
    return names[category] || category;
}

// Filter Transactions
function filterTransactions() {
    const filterSelect = document.getElementById('filterType');
    currentFilter = filterSelect.value;
    renderTransactions();
}

// Sort Transactions
function sortTransactions() {
    const sortSelect = document.getElementById('sortBy');
    currentSort = sortSelect.value;
    renderTransactions();
}

// Render Transactions List
function renderTransactions() {
    const transactionsList = document.getElementById('transactionsList');
    
    // Apply filters
    let filteredTransactions = transactions;
    if (currentFilter !== 'all') {
        filteredTransactions = transactions.filter(t => t.type === currentFilter);
    }

    // Apply sorting
    filteredTransactions = [...filteredTransactions].sort((a, b) => {
        switch(currentSort) {
            case 'date-desc':
                return new Date(b.date) - new Date(a.date);
            case 'date-asc':
                return new Date(a.date) - new Date(b.date);
            case 'amount-desc':
                return b.amount - a.amount;
            case 'amount-asc':
                return a.amount - b.amount;
            default:
                return 0;
        }
    });

    if (filteredTransactions.length === 0) {
        transactionsList.innerHTML = `
            <div class="no-transactions">
                <p>💳 No transactions found.</p>
                <p class="hint">Try adjusting your filters or add new transactions!</p>
            </div>
        `;
        return;
    }

    transactionsList.innerHTML = filteredTransactions.map(transaction => {
        const date = new Date(transaction.date);
        const formattedDate = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        
        return `
            <div class="transaction-item ${transaction.type}">
                <div class="transaction-left">
                    <div class="transaction-icon">
                        ${categoryIcons[transaction.category] || '📦'}
                    </div>
                    <div class="transaction-details">
                        <div class="transaction-description">${transaction.description}</div>
                        <div class="transaction-meta">
                            <span class="transaction-category">${getCategoryName(transaction.category)}</span>
                            <span class="transaction-date">📅 ${formattedDate}</span>
                        </div>
                    </div>
                </div>
                <div class="transaction-right">
                    <div class="transaction-amount ${transaction.type}">
                        ${transaction.type === 'income' ? '+' : '-'}${formatCurrency(transaction.amount)}
                    </div>
                    <button class="delete-transaction" onclick="deleteTransaction(${transaction.id})">
                        Delete
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// Delete Single Transaction
function deleteTransaction(id) {
    if (confirm('Are you sure you want to delete this transaction?')) {
        transactions = transactions.filter(t => t.id !== id);
        saveToLocalStorage();
        updateDashboard();
        showFeedback('Transaction deleted!', 'success');
    }
}

// Clear All Transactions
function clearAllTransactions() {
    if (transactions.length === 0) {
        alert('No transactions to clear!');
        return;
    }

    if (confirm('Are you sure you want to delete ALL transactions? This cannot be undone!')) {
        transactions = [];
        saveToLocalStorage();
        updateDashboard();
        showFeedback('All transactions cleared!', 'success');
    }
}

// Dark Mode Toggle
function toggleDarkMode() {
    darkMode = !darkMode;
    applyTheme();
    saveToLocalStorage();
}

function applyTheme() {
    const body = document.body;
    const themeBtn = document.getElementById('themeToggle');
    
    if (darkMode) {
        body.classList.add('dark-mode');
        themeBtn.textContent = '☀️ Light Mode';
    } else {
        body.classList.remove('dark-mode');
        themeBtn.textContent = '🌙 Dark Mode';
    }
}

// Export to PDF
function exportToPDF() {
    if (transactions.length === 0) {
        alert('No transactions to export! Add some transactions first.');
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    // Calculate totals
    const income = transactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);
    
    const expense = transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);
    
    const balance = income - expense;

    // Header
    doc.setFontSize(20);
    doc.setTextColor(102, 126, 234);
    doc.text('WealthView Finance Report', 105, 20, { align: 'center' });
    
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    const today = new Date().toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    });
    doc.text('Generated on: ' + today, 105, 28, { align: 'center' });

    // Summary Section
    doc.setFontSize(14);
    doc.setTextColor(0, 0, 0);
    doc.text('Financial Summary', 20, 45);
    
    doc.setFontSize(11);
    doc.setTextColor(40, 167, 69);
    doc.text('Total Income: ' + formatCurrency(income), 20, 55);
    
    doc.setTextColor(220, 53, 69);
    doc.text('Total Expense: ' + formatCurrency(expense), 20, 62);
    
    doc.setTextColor(102, 126, 234);
    doc.text('Current Balance: ' + formatCurrency(balance), 20, 69);

    // Budget Information
    if (budget > 0) {
        const remaining = budget - expense;
        const percentage = (expense / budget) * 100;
        
        doc.setFontSize(14);
        doc.setTextColor(0, 0, 0);
        doc.text('Budget Overview', 20, 85);
        
        doc.setFontSize(11);
        doc.setTextColor(100, 100, 100);
        doc.text('Monthly Budget: ' + formatCurrency(budget), 20, 95);
        doc.text('Spent: ' + formatCurrency(expense) + ' (' + percentage.toFixed(1) + '%)', 20, 102);
        doc.text('Remaining: ' + formatCurrency(remaining), 20, 109);
    }

    // Transactions Table
    let yPos = budget > 0 ? 125 : 85;
    
    doc.setFontSize(14);
    doc.setTextColor(0, 0, 0);
    doc.text('Transaction History', 20, yPos);
    
    yPos += 10;
    
    // Table headers
    doc.setFontSize(10);
    doc.setFillColor(102, 126, 234);
    doc.rect(20, yPos, 170, 8, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.text('Date', 25, yPos + 5);
    doc.text('Description', 55, yPos + 5);
    doc.text('Category', 110, yPos + 5);
    doc.text('Amount', 160, yPos + 5);
    
    yPos += 12;
    
    // Sort transactions by date (newest first)
    const sortedTransactions = [...transactions].sort((a, b) => 
        new Date(b.date) - new Date(a.date)
    );
    
    // Add transactions (limit to fit on page)
    doc.setFontSize(9);
    const maxTransactions = 20; // Limit to prevent overflow
    const displayTransactions = sortedTransactions.slice(0, maxTransactions);
    
    displayTransactions.forEach((transaction, index) => {
        if (yPos > 270) return; // Prevent overflow
        
        const date = new Date(transaction.date).toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric' 
        });
        
        // Alternate row colors
        if (index % 2 === 0) {
            doc.setFillColor(248, 249, 250);
            doc.rect(20, yPos - 4, 170, 7, 'F');
        }
        
        doc.setTextColor(0, 0, 0);
        doc.text(date, 25, yPos);
        
        // Truncate long descriptions
        const desc = transaction.description.length > 20 
            ? transaction.description.substring(0, 20) + '...' 
            : transaction.description;
        doc.text(desc, 55, yPos);
        
        doc.text(getCategoryName(transaction.category), 110, yPos);
        
        // Color-code amounts
        if (transaction.type === 'income') {
            doc.setTextColor(40, 167, 69);
            doc.text('+' + formatCurrency(transaction.amount), 160, yPos);
        } else {
            doc.setTextColor(220, 53, 69);
            doc.text('-' + formatCurrency(transaction.amount), 160, yPos);
        }
        
        yPos += 7;
    });
    
    // Footer
    if (sortedTransactions.length > maxTransactions) {
        doc.setFontSize(8);
        doc.setTextColor(100, 100, 100);
        doc.text(
            `Showing ${maxTransactions} of ${sortedTransactions.length} transactions`, 
            105, 
            yPos + 5, 
            { align: 'center' }
        );
    }
    
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text('Generated by Personal Finance Dashboard', 105, 285, { align: 'center' });
    
    // Save the PDF
    const filename = `finance_report_${new Date().toISOString().split('T')[0]}.pdf`;
    doc.save(filename);
    
    showFeedback('PDF exported successfully!', 'success');
}

// LocalStorage Functions
function saveToLocalStorage() {
    const data = {
        transactions: transactions,
        budget: budget,
        darkMode: darkMode
    };
    localStorage.setItem('financeData', JSON.stringify(data));
}

function loadFromLocalStorage() {
    const savedData = localStorage.getItem('financeData');
    
    if (savedData) {
        try {
            const data = JSON.parse(savedData);
            transactions = data.transactions || [];
            budget = data.budget || 0;
            darkMode = data.darkMode || false;
        } catch (error) {
            console.error('Error loading data from localStorage:', error);
            transactions = [];
            budget = 0;
            darkMode = false;
        }
    }
}

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}