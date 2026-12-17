const API = "http://localhost:5001"
const auth = () => ({ Authorization: `Bearer ${localStorage.getItem("token") || ""}` })

// GET ALL CLASSES
export const getClasses = async () => {
  const res = await fetch(`${API}/classes`, { headers: auth() })
  return await res.json()
}

// ADD CLASS
export const addClass = async (data) => {
  const res = await fetch(`${API}/classes`, {
    method: "POST",
    headers: { ...auth(), "Content-Type": "application/json" },
    body: JSON.stringify(data)
  })

  return await res.json()
}

// DELETE CLASS
export const deleteClass = async (id) => {
  const res = await fetch(`${API}/classes/${id}`, {
    method: "DELETE",
    headers: auth()
  })

  return await res.json()
}