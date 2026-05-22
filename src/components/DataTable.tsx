
import React, { useState, useMemo } from 'react';
import { ChevronUp, ChevronDown, ChevronRight, ChevronLeft, Search } from 'lucide-react';

interface Column<T> {
    header: string;
    accessor: keyof T | ((item: T) => React.ReactNode);
    sortable?: boolean;
    align?: 'left' | 'right' | 'center';
}

interface TableProps<T> {
    data: T[];
    columns: Column<T>[];
    pageSize?: number;
    renderExpandableRow?: (item: T) => React.ReactNode;
    searchPlaceholder?: string;
    onRowClick?: (item: T) => void;
}

export function DataTable<T extends { id: string | number }>({
    data,
    columns,
    pageSize = 10,
    renderExpandableRow,
    searchPlaceholder = "Search...",
    onRowClick
}: TableProps<T>) {
    const [sortConfig, setSortConfig] = useState<{ key: keyof T | null; direction: 'asc' | 'desc' }>({ key: null, direction: 'asc' });
    const [currentPage, setCurrentPage] = useState(1);
    const [searchTerm, setSearchTerm] = useState("");
    const [expandedRows, setExpandedRows] = useState<Set<string | number>>(new Set());

    const toggleSort = (key: keyof T) => {
        let direction: 'asc' | 'desc' = 'asc';
        if (sortConfig.key === key && sortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setSortConfig({ key, direction });
    };

    const filteredData = useMemo(() => {
        return data.filter(item =>
            Object.values(item).some(val =>
                String(val).toLowerCase().includes(searchTerm.toLowerCase())
            )
        );
    }, [data, searchTerm]);

    const sortedData = useMemo(() => {
        if (!sortConfig.key) return filteredData;
        return [...filteredData].sort((a, b) => {
            const aVal = a[sortConfig.key!];
            const bVal = b[sortConfig.key!];
            if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
            if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
            return 0;
        });
    }, [filteredData, sortConfig]);

    const paginatedData = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return sortedData.slice(start, start + pageSize);
    }, [sortedData, currentPage, pageSize]);

    const totalPages = Math.ceil(sortedData.length / pageSize);

    const toggleExpand = (id: string | number) => {
        const newExpanded = new Set(expandedRows);
        if (newExpanded.has(id)) newExpanded.delete(id);
        else newExpanded.add(id);
        setExpandedRows(newExpanded);
    };

    return (
        <div className="table-wrapper" style={{ width: '100%' }}>
            <div style={{ padding: '16px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <div style={{ position: 'relative', width: '250px' }}>
                    <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                    <input
                        type="text"
                        placeholder={searchPlaceholder}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={{
                            width: '100%',
                            padding: '8px 12px 8px 32px',
                            borderRadius: '6px',
                            border: '1px solid var(--border-color)',
                            fontSize: '14px',
                            outline: 'none',
                            backgroundColor: 'var(--card-bg)',
                            color: 'var(--text-primary)'
                        }}
                    />
                </div>
            </div>

            <div className="table-container">
                <table>
                    <thead>
                        <tr>
                            {renderExpandableRow !== undefined && <th style={{ width: '40px' }}></th>}
                            {columns.map((col, i) => (
                                <th
                                    key={i}
                                    onClick={() => col.sortable && typeof col.accessor === 'string' && toggleSort(col.accessor as keyof T)}
                                    style={{ cursor: col.sortable ? 'pointer' : 'default', textAlign: col.align || 'left' }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        {col.header}
                                        {col.sortable && sortConfig.key === col.accessor && (
                                            sortConfig.direction === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />
                                        )}
                                    </div>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {paginatedData.map((item) => (
                            <React.Fragment key={item.id}>
                                <tr onClick={() => onRowClick && onRowClick(item)} style={{ cursor: onRowClick ? 'pointer' : 'default' }}>
                                    {renderExpandableRow !== undefined && (
                                        <td onClick={(e) => { e.stopPropagation(); toggleExpand(item.id); }} style={{ width: '40px', cursor: 'pointer' }}>
                                            <ChevronRight size={16} style={{ transform: expandedRows.has(item.id) ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }} />
                                        </td>
                                    )}
                                    {columns.map((col, i) => (
                                        <td key={i} style={{ textAlign: col.align || 'left' }}>
                                            {typeof col.accessor === 'function' ? col.accessor(item) : (item[col.accessor] as React.ReactNode)}
                                        </td>
                                    ))}
                                </tr>
                                {expandedRows.has(item.id) && renderExpandableRow !== undefined && (
                                    <tr>
                                        <td colSpan={columns.length + (renderExpandableRow !== undefined ? 1 : 0)} style={{ backgroundColor: 'var(--bg-color)', padding: '20px' }}>
                                            {renderExpandableRow(item)}
                                        </td>
                                    </tr>
                                )}
                            </React.Fragment>
                        ))}
                    </tbody>
                </table>
            </div>

            <div style={{ padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
                    Showing {Math.min(filteredData.length, (currentPage - 1) * pageSize + 1)} to {Math.min(filteredData.length, currentPage * pageSize)} of {filteredData.length} entries
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                        disabled={currentPage === 1}
                        onClick={() => setCurrentPage(p => p - 1)}
                        style={{ padding: '6px 12px', border: '1px solid var(--border-color)', background: 'var(--card-bg)', borderRadius: '6px', opacity: currentPage === 1 ? 0.5 : 1 }}
                    >
                        <ChevronLeft size={16} />
                    </button>
                    <button
                        disabled={currentPage === totalPages}
                        onClick={() => setCurrentPage(p => p + 1)}
                        style={{ padding: '6px 12px', border: '1px solid var(--border-color)', background: 'var(--card-bg)', borderRadius: '6px', opacity: currentPage === totalPages ? 0.5 : 1 }}
                    >
                        <ChevronRight size={16} />
                    </button>
                </div>
            </div>
        </div>
    );
}
