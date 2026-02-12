use uuid::{NoContext, Timestamp, Uuid};
/// Gera UUID v7 (timestamp-based, sortable)
pub fn generate_id() -> String {
    let context = NoContext;
    Uuid::new_v7(Timestamp::now(&context)).to_string()
}

/// Gera UUID v4 (random) - para casos especiais
pub fn generate_uuid_v4() -> String {
    Uuid::new_v4().to_string()
}

/// Valida se string é UUID válido
pub fn is_valid_uuid(s: &str) -> bool {
    Uuid::parse_str(s).is_ok()
}
