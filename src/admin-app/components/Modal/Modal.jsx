import React, { useEffect, useRef } from 'react';

const Modal = ({ isOpen, onClose, title, children, size }) => {
  const modalRef = useRef();

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden'; // Prevent scrolling when modal is open
    } else {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset'; // Re-enable scrolling
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  const handleOverlayClick = (event) => {
    if (modalRef.current && !modalRef.current.contains(event.target)) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="aax-modal aax-active" onClick={handleOverlayClick}>
      <div className={`modal-content ${size ? `modal-${size}` : ''}`} ref={modalRef}>
        <div className="aax-modal-header">
          <h3 className="aax-modal-title">{title}</h3>
          <button className="aax-modal-close-btn" onClick={onClose} title="Close modal (ESC)">
            ✕
          </button>
        </div>
        <div className="aax-modal-body">
          {children}
        </div>
      </div>
    </div>
  );
};

export default Modal;
