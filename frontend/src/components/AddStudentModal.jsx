import React, { useState } from "react";
import { useMutation } from "@apollo/client";
import { ADD_STUDENT } from "../graphql/mutations";

function AddStudentModal({ onClose, onAdded }) {
    const [name, setName] = useState("");
    const [promo, setPromo] = useState("");
    const [error, setError] = useState("");
    const [addStudent, { loading }] = useMutation(ADD_STUDENT);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!name.trim()) {
            setError("Le nom est requis.");
            return;
        }
        if (!promo.trim()) {
            setError("La promo est requise.");
            return;
        }

        try {
            await addStudent({
                variables: { name: name.trim(), promo: promo.trim() },
            });
            onAdded();
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
                <h2 className="modal-title">Ajouter un élève</h2>
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Nom complet</label>
                        <input
                            className="form-input"
                            type="text"
                            placeholder="Prénom Nom"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            autoFocus
                        />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Promotion</label>
                        <input
                            className="form-input"
                            type="text"
                            placeholder="ex: 2025"
                            value={promo}
                            onChange={(e) => setPromo(e.target.value)}
                        />
                    </div>
                    {error && <div className="form-error">{error}</div>}
                    <div className="modal-actions">
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={onClose}
                        >
                            Annuler
                        </button>
                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={loading}
                        >
                            {loading ? "Ajout..." : "Ajouter"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default AddStudentModal;
