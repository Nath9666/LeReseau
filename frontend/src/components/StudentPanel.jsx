import React, { useState } from "react";
import { useQuery, useMutation } from "@apollo/client";
import { GET_STUDENT } from "../graphql/queries";
import {
    DELETE_STUDENT,
    ADD_RELATION,
    DELETE_RELATION,
    ARCHIVE_STUDENT,
    UNARCHIVE_STUDENT,
} from "../graphql/mutations";

function StudentPanel({ studentId, onClose, onNavigate, onRefetch }) {
    const { data, loading } = useQuery(GET_STUDENT, {
        variables: { id: studentId },
        fetchPolicy: "cache-and-network",
    });

    const [deleteStudent] = useMutation(DELETE_STUDENT);
    const [addRelation] = useMutation(ADD_RELATION);
    const [deleteRelation] = useMutation(DELETE_RELATION);
    const [archiveStudent] = useMutation(ARCHIVE_STUDENT);
    const [unarchiveStudent] = useMutation(UNARCHIVE_STUDENT);
    const [showAddParrain, setShowAddParrain] = useState(false);
    const [showAddFilliot, setShowAddFilliot] = useState(false);
    const [selectedParrain, setSelectedParrain] = useState(null);
    const [selectedFilliot, setSelectedFilliot] = useState(null);

    const student = data?.student;
    const sortByName = (arr) =>
        Array.from(arr || []).sort((a, b) =>
            (a.firstName || "").localeCompare(b.firstName || "", "fr", {
                sensitivity: "base",
            }),
        );

    const handleDelete = async () => {
        if (
            !window.confirm(
                `Supprimer ${student?.firstName} ${student?.lastName} et toutes ses relations ?`,
            )
        )
            return;
        try {
            await deleteStudent({ variables: { id: studentId } });
            onClose();
            onRefetch();
        } catch (err) {
            alert("Erreur : " + err.message);
        }
    };

    const handleAddParrain = async () => {
        if (!selectedParrain) return;
        try {
            await addRelation({
                variables: {
                    parrainId: selectedParrain,
                    filliotId: studentId,
                },
            });
            setShowAddParrain(false);
            setSelectedParrain(null);
            onRefetch();
        } catch (err) {
            alert("Erreur : " + err.message);
        }
    };

    const handleAddFilliot = async () => {
        if (!selectedFilliot) return;
        try {
            await addRelation({
                variables: {
                    parrainId: studentId,
                    filliotId: selectedFilliot,
                },
            });
            setShowAddFilliot(false);
            setSelectedFilliot(null);
            onRefetch();
        } catch (err) {
            alert("Erreur : " + err.message);
        }
    };

    const handleDeleteRelation = async (relationId) => {
        if (!window.confirm("Supprimer cette relation ?")) return;
        try {
            await deleteRelation({ variables: { id: relationId } });
            onRefetch();
        } catch (err) {
            alert("Erreur : " + err.message);
        }
    };

    const handleArchive = async () => {
        if (
            !window.confirm(
                `Archiver ${student?.firstName} ${student?.lastName} ? L'élève sera masqué du graphe mais conservé en base.`,
            )
        )
            return;
        try {
            await archiveStudent({ variables: { id: studentId } });
            onClose();
            onRefetch();
        } catch (err) {
            alert("Erreur : " + err.message);
        }
    };

    const handleUnarchive = async () => {
        try {
            await unarchiveStudent({ variables: { id: studentId } });
            onRefetch();
        } catch (err) {
            alert("Erreur : " + err.message);
        }
    };

    return (
        <div className="student-panel">
            <div className="panel-header">
                <div>
                    {loading && !student ? (
                        <div
                            className="panel-name"
                            style={{ color: "#c4c4c0" }}
                        >
                            Chargement...
                        </div>
                    ) : student ? (
                        <>
                            <div className="panel-name">
                                {student.firstName} {student.lastName}
                            </div>
                            <div className="panel-promo">
                                Promo {student.promo}
                            </div>
                        </>
                    ) : (
                        <div
                            className="panel-name"
                            style={{ color: "#c4c4c0" }}
                        >
                            Introuvable
                        </div>
                    )}
                </div>
                <button
                    className="panel-close"
                    onClick={onClose}
                    title="Fermer"
                >
                    ✕
                </button>
            </div>

            {student && (
                <>
                    <div className="panel-section">
                        <div className="panel-section-title">
                            Parrains ({student.parrains.length})
                        </div>
                        {student.parrains.length > 0 ? (
                            <ul className="panel-list">
                                {sortByName(student.parrains).map((p) => {
                                    const rel = student.parrainsRelations?.find(
                                        (r) => r.parrain.id === p.id,
                                    );
                                    return (
                                        <li
                                            key={p.id}
                                            className="panel-list-item"
                                        >
                                            <div
                                                onClick={() => onNavigate(p.id)}
                                                style={{
                                                    cursor: "pointer",
                                                    flex: 1,
                                                }}
                                            >
                                                <span
                                                    className="panel-list-dot"
                                                    style={{
                                                        background: "#E17055",
                                                    }}
                                                ></span>
                                                {p.firstName} {p.lastName}
                                                <span className="panel-list-promo">
                                                    {p.promo}
                                                </span>
                                            </div>
                                            {rel && (
                                                <button
                                                    onClick={() =>
                                                        handleDeleteRelation(
                                                            rel.id,
                                                        )
                                                    }
                                                    title="Supprimer la relation"
                                                    style={{
                                                        background: "none",
                                                        border: "none",
                                                        cursor: "pointer",
                                                        color: "#c4c4c0",
                                                        fontSize: "14px",
                                                        padding: "0 2px",
                                                        lineHeight: 1,
                                                        flexShrink: 0,
                                                    }}
                                                    onMouseEnter={(e) =>
                                                        (e.currentTarget.style.color =
                                                            "#e17055")
                                                    }
                                                    onMouseLeave={(e) =>
                                                        (e.currentTarget.style.color =
                                                            "#c4c4c0")
                                                    }
                                                >
                                                    ✕
                                                </button>
                                            )}
                                        </li>
                                    );
                                })}
                            </ul>
                        ) : (
                            <div className="panel-empty">Aucun parrain</div>
                        )}
                        <button
                            className="btn btn-sm"
                            onClick={() => setShowAddParrain(!showAddParrain)}
                            style={{
                                marginTop: "10px",
                                width: "100%",
                                background: showAddParrain
                                    ? "#e8e8e8"
                                    : "#f5f5f5",
                                border: "1px solid #e3e2de",
                                padding: "8px",
                                borderRadius: "6px",
                                cursor: "pointer",
                                fontSize: "12px",
                                fontWeight: "500",
                            }}
                        >
                            + Ajouter un parrain
                        </button>
                        {showAddParrain && (
                            <div style={{ marginTop: "10px" }}>
                                <select
                                    value={selectedParrain || ""}
                                    onChange={(e) =>
                                        setSelectedParrain(
                                            e.target.value || null,
                                        )
                                    }
                                    style={{
                                        width: "100%",
                                        padding: "8px",
                                        borderRadius: "6px",
                                        border: "1px solid #e3e2de",
                                        marginBottom: "8px",
                                        fontSize: "12px",
                                    }}
                                >
                                    <option value="">
                                        Sélectionner un étudiant
                                    </option>
                                    {data?.students
                                        ?.filter(
                                            (s) =>
                                                s.id !== studentId &&
                                                !student.parrains.some(
                                                    (p) => p.id === s.id,
                                                ),
                                        )
                                        .slice()
                                        .sort((a, b) =>
                                            (a.firstName || "").localeCompare(
                                                b.firstName || "",
                                                "fr",
                                                { sensitivity: "base" },
                                            ),
                                        )
                                        .map((s) => (
                                            <option key={s.id} value={s.id}>
                                                {s.firstName} {s.lastName} (
                                                {s.promo})
                                            </option>
                                        ))}
                                </select>
                                <div
                                    style={{
                                        display: "flex",
                                        gap: "6px",
                                    }}
                                >
                                    <button
                                        className="btn btn-sm"
                                        onClick={handleAddParrain}
                                        disabled={!selectedParrain}
                                        style={{
                                            flex: 1,
                                            background: selectedParrain
                                                ? "#37352f"
                                                : "#c4c4c0",
                                            color: "white",
                                            border: "none",
                                            padding: "6px",
                                            borderRadius: "4px",
                                            cursor: selectedParrain
                                                ? "pointer"
                                                : "not-allowed",
                                            fontSize: "12px",
                                        }}
                                    >
                                        Ajouter
                                    </button>
                                    <button
                                        className="btn btn-sm"
                                        onClick={() => {
                                            setShowAddParrain(false);
                                            setSelectedParrain(null);
                                        }}
                                        style={{
                                            flex: 1,
                                            background: "#f0f0f0",
                                            border: "1px solid #e3e2de",
                                            padding: "6px",
                                            borderRadius: "4px",
                                            cursor: "pointer",
                                            fontSize: "12px",
                                        }}
                                    >
                                        Annuler
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="panel-section">
                        <div className="panel-section-title">
                            Filliots ({student.filliots.length})
                        </div>
                        {student.filliots.length > 0 ? (
                            <ul className="panel-list">
                                {sortByName(student.filliots).map((f) => {
                                    const rel = student.filliotsRelations?.find(
                                        (r) => r.filliot.id === f.id,
                                    );
                                    return (
                                        <li
                                            key={f.id}
                                            className="panel-list-item"
                                        >
                                            <div
                                                onClick={() => onNavigate(f.id)}
                                                style={{
                                                    cursor: "pointer",
                                                    flex: 1,
                                                }}
                                            >
                                                <span
                                                    className="panel-list-dot"
                                                    style={{
                                                        background: "#6C5CE7",
                                                    }}
                                                ></span>
                                                {f.firstName} {f.lastName}
                                                <span className="panel-list-promo">
                                                    {f.promo}
                                                </span>
                                            </div>
                                            {rel && (
                                                <button
                                                    onClick={() =>
                                                        handleDeleteRelation(
                                                            rel.id,
                                                        )
                                                    }
                                                    title="Supprimer la relation"
                                                    style={{
                                                        background: "none",
                                                        border: "none",
                                                        cursor: "pointer",
                                                        color: "#c4c4c0",
                                                        fontSize: "14px",
                                                        padding: "0 2px",
                                                        lineHeight: 1,
                                                        flexShrink: 0,
                                                    }}
                                                    onMouseEnter={(e) =>
                                                        (e.currentTarget.style.color =
                                                            "#6c5ce7")
                                                    }
                                                    onMouseLeave={(e) =>
                                                        (e.currentTarget.style.color =
                                                            "#c4c4c0")
                                                    }
                                                >
                                                    ✕
                                                </button>
                                            )}
                                        </li>
                                    );
                                })}
                            </ul>
                        ) : (
                            <div className="panel-empty">Aucun filliot</div>
                        )}
                        <button
                            className="btn btn-sm"
                            onClick={() => setShowAddFilliot(!showAddFilliot)}
                            style={{
                                marginTop: "10px",
                                width: "100%",
                                background: showAddFilliot
                                    ? "#e8e8e8"
                                    : "#f5f5f5",
                                border: "1px solid #e3e2de",
                                padding: "8px",
                                borderRadius: "6px",
                                cursor: "pointer",
                                fontSize: "12px",
                                fontWeight: "500",
                            }}
                        >
                            + Ajouter un filliot
                        </button>
                        {showAddFilliot && (
                            <div style={{ marginTop: "10px" }}>
                                <select
                                    value={selectedFilliot || ""}
                                    onChange={(e) =>
                                        setSelectedFilliot(
                                            e.target.value || null,
                                        )
                                    }
                                    style={{
                                        width: "100%",
                                        padding: "8px",
                                        borderRadius: "6px",
                                        border: "1px solid #e3e2de",
                                        marginBottom: "8px",
                                        fontSize: "12px",
                                    }}
                                >
                                    <option value="">
                                        Sélectionner un étudiant
                                    </option>
                                    {data?.students
                                        ?.filter(
                                            (s) =>
                                                s.id !== studentId &&
                                                !student.filliots.some(
                                                    (f) => f.id === s.id,
                                                ),
                                        )
                                        .slice()
                                        .sort((a, b) =>
                                            (a.firstName || "").localeCompare(
                                                b.firstName || "",
                                                "fr",
                                                { sensitivity: "base" },
                                            ),
                                        )
                                        .map((s) => (
                                            <option key={s.id} value={s.id}>
                                                {s.firstName} {s.lastName} (
                                                {s.promo})
                                            </option>
                                        ))}
                                </select>
                                <div
                                    style={{
                                        display: "flex",
                                        gap: "6px",
                                    }}
                                >
                                    <button
                                        className="btn btn-sm"
                                        onClick={handleAddFilliot}
                                        disabled={!selectedFilliot}
                                        style={{
                                            flex: 1,
                                            background: selectedFilliot
                                                ? "#37352f"
                                                : "#c4c4c0",
                                            color: "white",
                                            border: "none",
                                            padding: "6px",
                                            borderRadius: "4px",
                                            cursor: selectedFilliot
                                                ? "pointer"
                                                : "not-allowed",
                                            fontSize: "12px",
                                        }}
                                    >
                                        Ajouter
                                    </button>
                                    <button
                                        className="btn btn-sm"
                                        onClick={() => {
                                            setShowAddFilliot(false);
                                            setSelectedFilliot(null);
                                        }}
                                        style={{
                                            flex: 1,
                                            background: "#f0f0f0",
                                            border: "1px solid #e3e2de",
                                            padding: "6px",
                                            borderRadius: "4px",
                                            cursor: "pointer",
                                            fontSize: "12px",
                                        }}
                                    >
                                        Annuler
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="panel-actions">
                        {student.archived ? (
                            <button
                                className="btn btn-sm"
                                onClick={handleUnarchive}
                                style={{
                                    background: "#f5f5f5",
                                    border: "1px solid #e3e2de",
                                    padding: "8px",
                                    borderRadius: "6px",
                                    cursor: "pointer",
                                    fontSize: "12px",
                                    width: "100%",
                                    marginBottom: "8px",
                                }}
                            >
                                Désarchiver
                            </button>
                        ) : (
                            <button
                                className="btn btn-sm"
                                onClick={handleArchive}
                                style={{
                                    background: "#f5f5f5",
                                    border: "1px solid #e3e2de",
                                    padding: "8px",
                                    borderRadius: "6px",
                                    cursor: "pointer",
                                    fontSize: "12px",
                                    width: "100%",
                                    marginBottom: "8px",
                                }}
                            >
                                Archiver
                            </button>
                        )}
                        <button
                            className="btn btn-danger btn-sm"
                            onClick={handleDelete}
                        >
                            Supprimer cet élève
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}

export default StudentPanel;
