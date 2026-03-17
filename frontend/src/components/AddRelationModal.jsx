import React, { useState } from "react";
import { useMutation } from "@apollo/client";
import { ADD_RELATION } from "../graphql/mutations";

function AddRelationModal({ students, onClose, onAdded }) {
    const [parrainId, setParrainId] = useState("");
    const [filliotId, setFilliotId] = useState("");
    const [error, setError] = useState("");
    const [addRelation, { loading }] = useMutation(ADD_RELATION);

    const sortedStudents = [...students].sort(
        (a, b) =>
            a.lastName.localeCompare(b.lastName, "fr") ||
            a.firstName.localeCompare(b.firstName, "fr"),
    );

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!parrainId || !filliotId) {
            setError("Veuillez sélectionner un parrain et un filliot.");
            return;
        }

        if (parrainId === filliotId) {
            setError("Un élève ne peut pas être son propre parrain.");
            return;
        }

        try {
            await addRelation({ variables: { parrainId, filliotId } });
            onAdded();
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
                <h2 className="modal-title">Ajouter une relation</h2>
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Parrain</label>
                        <select
                            className="form-select"
                            value={parrainId}
                            onChange={(e) => setParrainId(e.target.value)}
                        >
                            <option value="">Sélectionner le parrain...</option>
                            {sortedStudents.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.firstName} {s.lastName} ({s.promo})
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Filliot</label>
                        <select
                            className="form-select"
                            value={filliotId}
                            onChange={(e) => setFilliotId(e.target.value)}
                        >
                            <option value="">Sélectionner le filliot...</option>
                            {sortedStudents.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.firstName} {s.lastName} ({s.promo})
                                </option>
                            ))}
                        </select>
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

export default AddRelationModal;
