import '@testing-library/jest-dom/vitest'

// jsdom non implementa le finestre native.
HTMLDialogElement.prototype.showModal = function () { this.open = true }
HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new Event('close')) }
window.scrollTo = () => {}
