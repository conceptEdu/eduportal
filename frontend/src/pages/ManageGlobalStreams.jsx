
import React, { useEffect, useState } from "react";
import api from "../services/api";

const ManageGlobalStreams = ({ onBack, onHome }) => {
  const [classes, setClasses] = useState([]);
  const [streams, setStreams] = useState([]);
  const [globalClassId, setGlobalClassId] = useState("");
  const [streamName, setStreamName] = useState("Arts");
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const state = "Jharkhand";
  const board = "JAC";

  const fetchData = async () => {
    try {
      setLoading(true);

      const [classResponse, streamResponse] = await Promise.all([
        api.get("/super-admin/global-classes", {
          params: { state, board, status: "active" }
        }),
        api.get("/super-admin/global-streams", {
          params: { state, board }
        })
      ]);

      // Backend response: { success, count, data }
      const classData = classResponse.data?.data || [];
      const streamData = streamResponse.data?.data || [];

      const streamClasses = Array.isArray(classData)
        ? classData.filter(item => item.hasStreams && item.isActive)
        : [];

      setClasses(streamClasses);
      setStreams(Array.isArray(streamData) ? streamData : []);

    } catch (error) {
      setClasses([]);
      setStreams([]);

      setMessage(
        error.response?.data?.message || "Data load nahi ho paya."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const resetForm = () => {
    setGlobalClassId("");
    setStreamName("Arts");
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!globalClassId) {
      setMessage("Pehle Class select kijiye.");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      if (editingId) {
        await api.put(`/super-admin/global-streams/${editingId}`, {
          name: streamName
        });

        setMessage("Stream successfully update ho gayi.");
      } else {
        await api.post("/super-admin/global-streams", {
          globalClassId,
          name: streamName
        });

        setMessage("Stream successfully add ho gayi.");
      }

      resetForm();
      await fetchData();

    } catch (error) {
      setMessage(
        error.response?.data?.message || "Operation failed."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (stream) => {
    setEditingId(stream._id);
    setGlobalClassId(
      stream.globalClassId?._id || stream.globalClassId
    );
    setStreamName(stream.name);
    setMessage("");
  };

  const handleStatus = async (stream) => {
    try {
      setLoading(true);
      setMessage("");

      await api.patch(`/super-admin/global-streams/${stream._id}/status`, {
        isActive: !stream.isActive
      });

      setMessage("Stream status update ho gaya.");
      await fetchData();

    } catch (error) {
      setMessage(
        error.response?.data?.message || "Status update nahi hua."
      );
    } finally {
      setLoading(false);
    }
  };

  const getClassName = (stream) => {
    const id = stream.globalClassId?._id || stream.globalClassId;

    const found = classes.find(item => item._id === id);

    return found ? `Class ${found.classNumber}` : "Class";
  };

  return (
    <div className="container py-3">

      <div className="d-flex justify-content-between align-items-center mb-3">
        <h4 className="mb-0">Global Stream Master</h4>

        <button
          className="btn btn-outline-secondary btn-sm"
          onClick={onHome}
        >
          Home
        </button>
      </div>

      <p className="text-muted mb-3">
        State: {state} | Board: {board}
      </p>

      <div className="card p-3 mb-4">
        <h5>{editingId ? "Update Stream" : "Add New Stream"}</h5>

        <form onSubmit={handleSubmit}>

          <div className="mb-3">
            <label className="form-label">Select Class</label>

            <select
              className="form-select"
              value={globalClassId}
              onChange={(e) => setGlobalClassId(e.target.value)}
              required
              disabled={loading}
            >
              <option value="">Select Class</option>

              {classes.map(item => (
                <option key={item._id} value={item._id}>
                  Class {item.classNumber}
                </option>
              ))}
            </select>
          </div>

          <div className="mb-3">
            <label className="form-label">Select Stream</label>

            <select
              className="form-select"
              value={streamName}
              onChange={(e) => setStreamName(e.target.value)}
              required
              disabled={loading}
            >
              <option value="Arts">Arts</option>
              <option value="Science">Science</option>
              <option value="Commerce">Commerce</option>
            </select>
          </div>

          <div className="d-flex gap-2">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading
                ? "Please wait..."
                : editingId
                  ? "Update Stream"
                  : "Add Stream"}
            </button>

            {editingId && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={resetForm}
                disabled={loading}
              >
                Cancel
              </button>
            )}
          </div>

        </form>
      </div>

      {message && (
        <div className="alert alert-info" role="status">
          {message}
        </div>
      )}

      <h5>Available Global Streams</h5>

      {loading && <p>Loading...</p>}

      {!loading && streams.length === 0 && (
        <p className="text-muted">
          Abhi koi stream available nahi hai.
        </p>
      )}

      <div className="row">
        {streams.map(stream => (
          <div className="col-12 col-md-6 mb-3" key={stream._id}>

            <div className="card p-3">

              <div className="d-flex justify-content-between">
                <strong>
                  {getClassName(stream)} - {stream.name}
                </strong>

                <span
                  className={`badge ${
                    stream.isActive
                      ? "bg-success"
                      : "bg-secondary"
                  }`}
                >
                  {stream.isActive ? "Active" : "Inactive"}
                </span>
              </div>

              <div className="d-flex gap-2 mt-3">
                <button
                  className="btn btn-outline-primary btn-sm"
                  onClick={() => handleEdit(stream)}
                  disabled={loading}
                >
                  Edit
                </button>

                <button
                  className={`btn btn-sm ${
                    stream.isActive
                      ? "btn-outline-danger"
                      : "btn-outline-success"
                  }`}
                  onClick={() => handleStatus(stream)}
                  disabled={loading}
                >
                  {stream.isActive ? "Deactivate" : "Activate"}
                </button>
              </div>

            </div>
          </div>
        ))}
      </div>

      <div className="mt-3">
        <button
          className="btn btn-outline-secondary"
          onClick={onBack}
        >
          Back
        </button>
      </div>

    </div>
  );
};

export default ManageGlobalStreams;
