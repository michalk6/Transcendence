import Pagination from 'react-bootstrap/Pagination'

export default function ListPagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) {
    return null
  }

  return (
    <Pagination size="sm" className="mb-2 justify-content-center">
      <Pagination.Prev
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      />
      <Pagination.Item disabled>
        {page} / {totalPages}
      </Pagination.Item>
      <Pagination.Next
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
      />
    </Pagination>
  )
}
