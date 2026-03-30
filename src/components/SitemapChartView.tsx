import { useEffect, useState } from "react";
import { Maximize, Minimize } from "lucide-react";
import {
    ReactFlow,
    Background,
    Controls,
    Node,
    Edge,
    Position,
    Handle,
    useNodesState,
    useEdgesState,
    MiniMap,
    Panel,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { type SitemapPage } from "@/stores/sitemapStore";

interface SitemapChartViewProps {
    pages: SitemapPage[];
}

const PAGE_NODE_WIDTH = 320;
const NODE_X_SPACING = PAGE_NODE_WIDTH + 80;

// Base padding and height values for dynamic Y placement calculations
const NODE_BASE_HEIGHT = 100; // Header, padding, margins
const SECTION_HEIGHT = 70; // Approximation of each section's height
const EDGE_ROUTING_GAP = 120; // Extra breathing room for the edge lines

function PageNode({ data }: { data: { page: SitemapPage; isRoot: boolean } }) {
    const { page, isRoot } = data;

    return (
        <div className="bg-white border rounded-xl shadow-sm w-[320px] overflow-hidden flex flex-col">
            {!isRoot && <Handle type="target" position={Position.Top} className="!bg-[#212cff] w-2 h-2" />}
            
            <div className="bg-gray-50 border-b px-4 py-3 font-semibold text-gray-900 cursor-grab active:cursor-grabbing relative">
                {page.name}
            </div>
            
            <div className="p-3 bg-white flex flex-col gap-2">
                {page.sections.map((section, idx) => (
                    <div key={idx} className="border border-gray-100 bg-gray-50 rounded-md p-2 flex gap-2">
                        <div className="text-[#212cff] mt-0.5">
                           <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>
                        </div>
                        <div className="flex-1">
                            <div className="text-xs font-semibold text-gray-800">{section.title}</div>
                            <div className="text-[10px] text-gray-500 leading-tight mt-1">{section.description}</div>
                        </div>
                    </div>
                ))}
                {page.sections.length === 0 && (
                    <div className="text-xs text-center text-gray-400 py-2">No sections</div>
                )}
            </div>

            {isRoot && <Handle type="source" position={Position.Bottom} className="!bg-[#212cff] w-2 h-2" />}
        </div>
    );
}

const nodeTypes = {
    pageNode: PageNode,
};

export function SitemapChartView({ pages }: SitemapChartViewProps) {
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
    const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

    useEffect(() => {
        if (pages.length === 0) {
            setNodes([]);
            setEdges([]);
            return;
        }

        const rootPage = pages[0];
        const childPages = pages.slice(1);

        const newNodes: Node[] = [];
        const newEdges: Edge[] = [];

        // Add root node at x=0, y=0
        newNodes.push({
            id: `page-0`,
            type: "pageNode",
            position: { x: 0, y: 0 },
            data: { page: rootPage, isRoot: true },
        });

        // Add child nodes side-by-side after the root node
        const totalChildrenWidth = childPages.length * NODE_X_SPACING;
        let startX = -(totalChildrenWidth / 2) + (PAGE_NODE_WIDTH / 2) + 40;

        childPages.forEach((page, index) => {
            const nodeId = `page-${index + 1}`;
            newNodes.push({
                id: nodeId,
                type: "pageNode",
                position: { x: startX, y: 500 }, // Default guess, will be corrected by effect
                data: { page, isRoot: false },
            });

            newEdges.push({
                id: `edge-0-${index + 1}`,
                source: `page-0`,
                target: nodeId,
                type: "smoothstep",
                animated: false,
                style: { stroke: "#c3c6ef", strokeWidth: 2 },
            });

            startX += NODE_X_SPACING;
        });

        setNodes(newNodes);
        setEdges(newEdges);
    }, [pages, setNodes, setEdges]);

    // Continuously align child Y-positions precisely using React Flow's rendered node measurements
    useEffect(() => {
        if (nodes.length === 0) return;

        const rootNode = nodes.find(n => n.id === 'page-0');
        // React Flow v12 populates .measured.height once the DOM element is rendered and measured
        if (rootNode && rootNode.measured?.height) {
            const requiredYPosition = rootNode.position.y + rootNode.measured.height + EDGE_ROUTING_GAP;
            
            let changed = false;
            const updatedNodes = nodes.map(node => {
                if (node.id !== 'page-0' && node.position.y !== requiredYPosition) {
                    changed = true;
                    return { ...node, position: { ...node.position, y: requiredYPosition } };
                }
                return node;
            });

            if (changed) {
                setNodes(updatedNodes);
            }
        }
    }, [nodes, setNodes]);

    return (
        <div 
            className={
                isFullscreen
                    ? "fixed inset-0 z-50 bg-gray-50 flex flex-col"
                    : "w-full h-full border border-gray-200 rounded-xl bg-gray-50 overflow-hidden relative"
            }
        >
            <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                nodeTypes={nodeTypes}
                fitView
                fitViewOptions={{ padding: 0.2 }}
                minZoom={0.1}
                maxZoom={1.5}
                attributionPosition="bottom-right"
            >
                <Panel position="top-right" className="m-4">
                    <button
                        onClick={() => setIsFullscreen(!isFullscreen)}
                        className="bg-white border border-gray-200 shadow-sm rounded-md p-2 text-gray-600 hover:text-gray-900 transition-colors flex items-center justify-center gap-2"
                        title={isFullscreen ? "Exit Full Screen" : "Full Screen"}
                    >
                        {isFullscreen ? (
                            <>
                                <Minimize className="h-4 w-4" />
                                <span className="text-sm font-medium pr-1">Exit</span>
                            </>
                        ) : (
                            <>
                                <Maximize className="h-4 w-4" />
                                <span className="text-sm font-medium pr-1">Full Screen</span>
                            </>
                        )}
                    </button>
                </Panel>
                
                <Background color="#ccc" gap={16} size={1} />
                <Controls />
                <MiniMap 
                    zoomable 
                    pannable 
                    nodeColor={() => '#212cff'}
                    maskColor="rgba(240, 240, 240, 0.6)"
                    className="rounded-lg shadow-sm border border-gray-200"
                />
            </ReactFlow>
        </div>
    );
}
