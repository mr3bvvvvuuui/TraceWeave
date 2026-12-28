//! SQLite persistence layer for TraceWeave.
//!
//! Implemented in Milestone M1 (`docs/ROADMAP.md`):
//! explicit schema, versioned migrations, WAL mode, foreign keys, and repositories.
//! This crate intentionally declares no database dependencies in M0.

#![forbid(unsafe_code)]
