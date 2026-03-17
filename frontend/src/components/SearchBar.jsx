import React, { useState, useRef, useEffect } from "react";

function SearchBar({ students, onSelect }) {
    const [query, setQuery] = useState("");
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef(null);

    const filtered = query.trim()
        ? students
              .filter((s) => {
                  const fullName = `${s.firstName} ${s.lastName}`.toLowerCase();
                  const q = query.toLowerCase();
                  return (
                      fullName.includes(q) || s.promo.toLowerCase().includes(q)
                  );
              })
              .slice(0, 10)
        : [];

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(e.target)
            ) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () =>
            document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Raccourci clavier Ctrl+K pour focus
    useEffect(() => {
        const handleKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "k") {
                e.preventDefault();
                containerRef.current?.querySelector("input")?.focus();
            }
            if (e.key === "Escape") {
                setIsOpen(false);
                containerRef.current?.querySelector("input")?.blur();
            }
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, []);

    const handleSelect = (student) => {
        onSelect(student.id);
        setQuery("");
        setIsOpen(false);
    };

    return (
        <div className="search-container" ref={containerRef}>
            <span className="search-icon">
                <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <circle cx="11" cy="11" r="8" />
                    <path d="M21 21l-4.35-4.35" />
                </svg>
            </span>
            <input
                className="search-input"
                type="text"
                placeholder="Rechercher un élève...  (Ctrl+K)"
                value={query}
                onChange={(e) => {
                    setQuery(e.target.value);
                    setIsOpen(true);
                }}
                onFocus={() => query.trim() && setIsOpen(true)}
            />
            {isOpen && query.trim() && (
                <div className="search-results">
                    {filtered.length > 0 ? (
                        filtered.map((s) => (
                            <div
                                key={s.id}
                                className="search-item"
                                onClick={() => handleSelect(s)}
                            >
                                <span className="search-item-name">
                                    {s.firstName} {s.lastName}
                                </span>
                                <span className="search-item-promo">
                                    {s.promo}
                                </span>
                            </div>
                        ))
                    ) : (
                        <div className="search-empty">
                            Aucun résultat pour « {query} »
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default SearchBar;
