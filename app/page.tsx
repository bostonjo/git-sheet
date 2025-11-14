"use client";

import { useState, useEffect } from "react";

interface Participant {
  id: string;
  name: string;
  exclusions: string[]; // IDs of people they can't be assigned to
}

interface Assignment {
  giverId: string;
  receiverId: string;
}

export default function SecretSanta() {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [newName, setNewName] = useState("");
  const [selectedParticipant, setSelectedParticipant] = useState<string | null>(null);
  const [viewAssignment, setViewAssignment] = useState<string | null>(null);
  const [assignmentName, setAssignmentName] = useState("");

  // Load from localStorage on mount
  useEffect(() => {
    const savedParticipants = localStorage.getItem("secretSantaParticipants");
    const savedAssignments = localStorage.getItem("secretSantaAssignments");
    
    if (savedParticipants) {
      setParticipants(JSON.parse(savedParticipants));
    }
    if (savedAssignments) {
      setAssignments(JSON.parse(savedAssignments));
    }
  }, []);

  // Save to localStorage whenever participants or assignments change
  // Always persist the current state to keep localStorage in sync with UI
  useEffect(() => {
    if (participants.length === 0) {
      localStorage.removeItem("secretSantaParticipants");
    } else {
      localStorage.setItem("secretSantaParticipants", JSON.stringify(participants));
    }
  }, [participants]);

  useEffect(() => {
    if (assignments.length === 0) {
      localStorage.removeItem("secretSantaAssignments");
    } else {
      localStorage.setItem("secretSantaAssignments", JSON.stringify(assignments));
    }
  }, [assignments]);

  const addParticipant = () => {
    if (newName.trim()) {
      const newParticipant: Participant = {
        id: Date.now().toString(),
        name: newName.trim(),
        exclusions: [],
      };
      setParticipants([...participants, newParticipant]);
      setNewName("");
    }
  };

  const removeParticipant = (id: string) => {
    setParticipants(participants.filter((p) => p.id !== id));
    // Remove from exclusions of other participants
    setParticipants((prev) =>
      prev.map((p) => ({
        ...p,
        exclusions: p.exclusions.filter((exId) => exId !== id),
      }))
    );
    // Clear assignments if participant was removed
    setAssignments([]);
  };

  const toggleExclusion = (participantId: string, exclusionId: string) => {
    setParticipants((prev) =>
      prev.map((p) => {
        if (p.id === participantId) {
          const hasExclusion = p.exclusions.includes(exclusionId);
          return {
            ...p,
            exclusions: hasExclusion
              ? p.exclusions.filter((id) => id !== exclusionId)
              : [...p.exclusions, exclusionId],
          };
        }
        // Also add mutual exclusion
        if (p.id === exclusionId) {
          const hasExclusion = p.exclusions.includes(participantId);
          return {
            ...p,
            exclusions: hasExclusion
              ? p.exclusions.filter((id) => id !== participantId)
              : [...p.exclusions, participantId],
          };
        }
        return p;
      })
    );
    // Clear assignments if exclusions changed
    setAssignments([]);
  };

  const generateAssignments = () => {
    if (participants.length < 2) {
      alert("You need at least 2 participants!");
      return;
    }

    // Helper function to check if an assignment is valid
    const isValidAssignment = (giverId: string, receiverId: string): boolean => {
      if (giverId === receiverId) return false;
      const giver = participants.find(p => p.id === giverId);
      return giver ? !giver.exclusions.includes(receiverId) : false;
    };

    // Try multiple times with random shuffles
    const maxAttempts = 1000;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      // Create a shuffled list of receiver IDs
      const receiverIds = participants.map(p => p.id).sort(() => Math.random() - 0.5);
      const assignments: Assignment[] = [];
      const usedReceivers = new Set<string>();
      let allValid = true;

      // Try to assign each giver to a receiver
      for (const giver of participants) {
        // Find available receivers for this giver
        const available = receiverIds.filter(
          receiverId =>
            !usedReceivers.has(receiverId) &&
            isValidAssignment(giver.id, receiverId)
        );

        // If no valid receiver found, this attempt failed
        if (available.length === 0) {
          allValid = false;
          break;
        }

        // Randomly select from available receivers
        const selectedReceiver = available[Math.floor(Math.random() * available.length)];
        assignments.push({ giverId: giver.id, receiverId: selectedReceiver });
        usedReceivers.add(selectedReceiver);
      }

      // If we successfully assigned everyone, we're done
      if (allValid && assignments.length === participants.length) {
        setAssignments(assignments);
        return;
      }
    }

    // If we get here, try a fallback: allow assignments that violate exclusions
    // but still ensure no one gets themselves
    for (let attempt = 0; attempt < 100; attempt++) {
      const receiverIds = participants.map(p => p.id).sort(() => Math.random() - 0.5);
      const assignments: Assignment[] = [];
      const usedReceivers = new Set<string>();
      let allValid = true;

      for (const giver of participants) {
        const available = receiverIds.filter(
          receiverId => !usedReceivers.has(receiverId) && receiverId !== giver.id
        );

        if (available.length === 0) {
          allValid = false;
          break;
        }

        const selectedReceiver = available[Math.floor(Math.random() * available.length)];
        assignments.push({ giverId: giver.id, receiverId: selectedReceiver });
        usedReceivers.add(selectedReceiver);
      }

      if (allValid && assignments.length === participants.length) {
        setAssignments(assignments);
        return;
      }
    }

    // If we still can't generate, show an error
    alert("Could not generate valid assignments. Please check that your exclusions are not too restrictive.");
  };

  const getAssignment = (participantName: string) => {
    const participant = participants.find((p) => p.name.toLowerCase() === participantName.toLowerCase());
    if (!participant) return null;

    const assignment = assignments.find((a) => a.giverId === participant.id);
    if (!assignment) return null;

    const receiver = participants.find((p) => p.id === assignment.receiverId);
    return receiver?.name || null;
  };

  const clearAll = () => {
    if (confirm("Are you sure you want to clear everything?")) {
      setParticipants([]);
      setAssignments([]);
      localStorage.removeItem("secretSantaParticipants");
      localStorage.removeItem("secretSantaAssignments");
      setViewAssignment(null);
      setAssignmentName("");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-pink-50 to-rose-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold text-red-600 dark:text-red-400 mb-2">
            🎅 Secret Santa
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Organize your Secret Santa gift exchange
          </p>
        </div>

        {/* Add Participant Section */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-2xl font-semibold mb-4 text-gray-800 dark:text-gray-200">
            Add Participants
          </h2>
          <div className="flex gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && addParticipant()}
              placeholder="Enter participant name"
              className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 dark:bg-gray-700 dark:text-white"
            />
            <button
              onClick={addParticipant}
              className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
            >
              Add
            </button>
          </div>
        </div>

        {/* Participants List */}
        {participants.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-200">
                Participants ({participants.length})
              </h2>
              <button
                onClick={clearAll}
                className="px-4 py-2 text-sm bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
              >
                Clear All
              </button>
            </div>
            <div className="space-y-3">
              {participants.map((participant) => (
                <div
                  key={participant.id}
                  className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-medium text-gray-800 dark:text-gray-200">
                      {participant.name}
                    </span>
                    {participant.exclusions.length > 0 && (
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        ({participant.exclusions.length} exclusion{participant.exclusions.length > 1 ? "s" : ""})
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setSelectedParticipant(selectedParticipant === participant.id ? null : participant.id)}
                      className="px-3 py-1 text-sm bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded hover:bg-blue-200 dark:hover:bg-blue-800 transition-colors"
                    >
                      {selectedParticipant === participant.id ? "Hide Exclusions" : "Set Exclusions"}
                    </button>
                    <button
                      onClick={() => removeParticipant(participant.id)}
                      className="px-3 py-1 text-sm bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 rounded hover:bg-red-200 dark:hover:bg-red-800 transition-colors"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Exclusions Editor */}
            {selectedParticipant && (
              <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <h3 className="font-semibold mb-2 text-gray-800 dark:text-gray-200">
                  Exclusions for {participants.find((p) => p.id === selectedParticipant)?.name}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  Select people who should not be assigned to this person:
                </p>
                <div className="flex flex-wrap gap-2">
                  {participants
                    .filter((p) => p.id !== selectedParticipant)
                    .map((p) => {
                      const isExcluded = participants
                        .find((participant) => participant.id === selectedParticipant)
                        ?.exclusions.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          onClick={() => toggleExclusion(selectedParticipant, p.id)}
                          className={`px-3 py-1 rounded text-sm transition-colors ${
                            isExcluded
                              ? "bg-red-200 dark:bg-red-800 text-red-800 dark:text-red-200"
                              : "bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600"
                          }`}
                        >
                          {p.name} {isExcluded && "✕"}
                        </button>
                      );
                    })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Generate Assignments */}
        {participants.length >= 2 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-200 mb-2">
                  Generate Assignments
                </h2>
                <p className="text-gray-600 dark:text-gray-400 text-sm">
                  {assignments.length > 0
                    ? "Assignments generated! View individual assignments below."
                    : "Click the button to randomly assign Secret Santas."}
                </p>
              </div>
              <button
                onClick={generateAssignments}
                disabled={participants.length < 2}
                className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {assignments.length > 0 ? "Regenerate" : "Generate Assignments"}
              </button>
            </div>
          </div>
        )}

        {/* View Assignment */}
        {assignments.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-semibold mb-4 text-gray-800 dark:text-gray-200">
              View Your Assignment
            </h2>
            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={assignmentName}
                onChange={(e) => setAssignmentName(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && setViewAssignment(assignmentName)}
                placeholder="Enter your name"
                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 dark:bg-gray-700 dark:text-white"
              />
              <button
                onClick={() => setViewAssignment(assignmentName)}
                className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
              >
                View
              </button>
            </div>
            {viewAssignment && (
              <div className="mt-4 p-6 bg-gradient-to-r from-red-100 to-pink-100 dark:from-red-900/30 dark:to-pink-900/30 rounded-lg border-2 border-red-300 dark:border-red-700">
                {getAssignment(viewAssignment) ? (
                  <div className="text-center">
                    <p className="text-lg text-gray-700 dark:text-gray-300 mb-2">
                      Hi <span className="font-bold">{viewAssignment}</span>!
                    </p>
                    <p className="text-2xl font-bold text-red-600 dark:text-red-400 mb-2">
                      🎁 You are Secret Santa for:
                    </p>
                    <p className="text-3xl font-extrabold text-red-700 dark:text-red-300">
                      {getAssignment(viewAssignment)}
                    </p>
                  </div>
                ) : (
                  <p className="text-center text-gray-600 dark:text-gray-400">
                    No assignment found for "{viewAssignment}". Please check the spelling.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {participants.length === 0 && (
          <div className="text-center text-gray-500 dark:text-gray-400 mt-8">
            <p className="text-lg">Get started by adding participants above! 🎄</p>
          </div>
        )}
      </div>
    </div>
  );
}
