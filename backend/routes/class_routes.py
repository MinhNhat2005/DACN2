from flask import Blueprint, request, jsonify
from db import get_db

from role_routes import auth_required
class_bp = Blueprint("classes", __name__)


# =========================
# GET ALL CLASSES
# =========================
@class_bp.route("/classes", methods=["GET"])
@auth_required('admin')
def get_classes():

    db = get_db()
    cursor = db.cursor(dictionary=True)

    cursor.execute("SELECT * FROM classes")
    data = cursor.fetchall()

    cursor.close()
    db.close()

    return jsonify(data)


# =========================
# ADD CLASS
# =========================
@class_bp.route("/classes", methods=["POST"])
@auth_required('admin')
def add_class():

    data = request.json

    db = get_db()
    cursor = db.cursor()

    sql = "INSERT INTO classes (id,name,faculty) VALUES (%s,%s,%s)"
    val = (data["id"], data["name"], data["faculty"])

    cursor.execute(sql, val)

    db.commit()

    cursor.close()
    db.close()

    return jsonify({"message": "Class added"})


# =========================
# DELETE CLASS
# =========================
@class_bp.route("/classes/<id>", methods=["DELETE"])
@auth_required('admin')
def delete_class(id):

    db = get_db()
    cursor = db.cursor()

    cursor.execute("DELETE FROM classes WHERE id=%s", (id,))
    db.commit()

    cursor.close()
    db.close()

    return jsonify({"message": "Class deleted"})



@class_bp.route('/classes/<id>', methods=['PUT'])
@auth_required('admin')
def update_class(id):
    data = request.json

    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("""
        UPDATE classes
        SET name=%s, faculty=%s
        WHERE id=%s
    """, (data['name'], data['faculty'], id))

    conn.commit()
    cursor.close()
    conn.close()

    return jsonify({"message": "Updated successfully"})
