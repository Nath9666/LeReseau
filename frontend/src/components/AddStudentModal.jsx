import React, { useState } from "react";
import { useMutation } from "@apollo/client";
import { ADD_STUDENT } from "../graphql/mutations";

function AddStudentModal({ onClose, onAdded }) {
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [promo, setPromo] = useState("");
    const [error, setError] = useState("");
    const [addStudent, { loading }] = useMutation(ADD_STUDENT);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!firstName.trim()) {
            setError("Le prénom est requis.");
            return;
        }
        if (!lastName.trim()) {
            setError("Le nom de famille est requis.");
            return;
        }
        if (!promo.trim()) {
            setError("La promo est requise.");
            return;
        }

        try {
            await addStudent({
                variables: {
                    firstName: firstName.trim(),
                    lastName: lastName.trim(),
                    promo: promo.trim(),
                },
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
                        <label className="form-label">Prénom</label>
                        <input
                            className="form-input"
                            type="text"
                            placeholder="Prénom"
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                            autoFocus
                        />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Nom de famille</label>
                        <input
                            className="form-input"
                            type="text"
                            placeholder="NOM"
                            value={lastName}
                            onChange={(e) =>
                                setLastName(e.target.value.toUpperCase())
                            }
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
