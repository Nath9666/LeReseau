import React, { useState, useCallback, useRef, useMemo } from "react";
import { useQuery } from "@apollo/client";
import { GET_GRAPH_DATA } from "./graphql/queries";
import Graph from "./components/Graph";
import SearchBar from "./components/SearchBar";
import AddStudentModal from "./components/AddStudentModal";
import StudentPanel from "./components/StudentPanel";
import IconUser from "./components/icon/IconUser";

function App() {
    const { data, loading, error, refetch } = useQuery(GET_GRAPH_DATA, {
        pollInterval: 30000,
    });

    const [selectedStudent, setSelectedStudent] = useState(null);
    const [showAddStudent, setShowAddStudent] = useState(false);
    const graphRef = useRef();

    const handleNodeClick = useCallback((node) => {
        setSelectedStudent(node);
        if (node && graphRef.current) {
            graphRef.current.centerAt(node.x, node.y, 3);
        }
    }, []);

    const handleSearchSelect = useCallback((studentId) => {
        if (graphRef.current) {
            const node = graphRef.current.findNode(studentId);
            if (node) {
                setSelectedStudent(node);
                graphRef.current.centerAt(node.x, node.y, 3);
            }
        }
    }, []);

    const handleClosePanel = useCallback(() => {
        setSelectedStudent(null);
        if (graphRef.current) {
            graphRef.current.zoomToFit();
        }
    }, []);

    const graphData = useMemo(() => {
        if (!data) return { nodes: [], links: [] };

        const nodes = data.students.map((s) => ({
            id: s.id,
            name:
                s.name.split(" ")[0] + " " + s.name.split(" ")[1].toUpperCase(),
            promo: s.promo,
        }));

        const links = data.relations.map((r) => ({
            id: r.id,
            source: r.parrain.id,
            target: r.filliot.id,
        }));

        return { nodes, links };
    }, [data]);

    if (loading && !data) {
        return (
            <div className="loading">
                <div className="loading-spinner"></div>
                <span>Chargement du réseau...</span>
            </div>
        );
    }

    if (error) {
        return (
            <div className="error">
                <span>Erreur de connexion au serveur</span>
                <p
                    style={{
                        fontSize: "13px",
                        marginTop: "8px",
                        color: "#1e1e1e",
                    }}
                >
                    {error.message}
                </p>
            </div>
        );
    }

    return (
        <div className="app">
            <header className="header">
                <div className="header-left">
                    <h1 className="logo">LeRéseau</h1>
                </div>
                <div className="header-center">
                    <SearchBar
                        students={data?.students || []}
                        onSelect={handleSearchSelect}
                    />
                </div>
                <div className="header-right">
                    <button
                        className="btn btn-secondary"
                        onClick={() => setShowAddStudent(true)}
                    >
                        <IconUser />
                    </button>
                </div>
            </header>

            <main className="main">
                <Graph
                    ref={graphRef}
                    graphData={graphData}
                    selectedStudent={selectedStudent}
                    onNodeClick={handleNodeClick}
                />

                {selectedStudent && (
                    <StudentPanel
                        studentId={selectedStudent.id}
                        onClose={handleClosePanel}
                        onNavigate={handleSearchSelect}
                        onRefetch={refetch}
                    />
                )}
            </main>

            {graphData.nodes.length === 0 && (
                <div className="empty-state">
                    <div className="empty-state-icon">🎓</div>
                    <h2>Aucun élève pour le moment</h2>
                    <p>
                        Commencez par ajouter des élèves, puis créez des
                        relations de parrainage.
                    </p>
                    <button
                        className="btn btn-primary"
                        onClick={() => setShowAddStudent(true)}
                    >
                        Ajouter le premier élève
                    </button>
                </div>
            )}

            {showAddStudent && (
                <AddStudentModal
                    onClose={() => setShowAddStudent(false)}
                    onAdded={() => {
                        refetch();
                        setShowAddStudent(false);
                    }}
                />
            )}
        </div>
    );
}

export default App;
