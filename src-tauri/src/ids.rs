/// Sistema de IDs de negócio para o Plane.so
///
/// Prefixos padronizados:
/// - WI: Work Item
/// - PRJ: Projeto (único prefixo permitido)
/// - MOD: Módulo
/// - CYC: Ciclo (Sprint)
/// - VW: View
/// - PG: Página
/// - EPIC: Epic
///
/// IDs são gerados no Rust, nunca em triggers SQL.
/// A sequência numérica é controlada por colunas wi_sequence na tabela projects.

#[derive(Debug, Clone, Copy, PartialEq)]
pub enum EntityPrefix {
    WorkItem, // WI
    Project,  // PRJ
    Module,   // MOD
    Cycle,    // CYC
    View,     // VW
    Page,     // PG
    Epic,     // EPIC
}

impl EntityPrefix {
    /// Retorna o prefixo string para cada tipo de entidade
    pub fn as_str(&self) -> &'static str {
        match self {
            EntityPrefix::WorkItem => "WI",
            EntityPrefix::Project => "PRJ",
            EntityPrefix::Module => "MOD",
            EntityPrefix::Cycle => "CYC",
            EntityPrefix::View => "VW",
            EntityPrefix::Page => "PG",
            EntityPrefix::Epic => "EPIC",
        }
    }

    /// Formata um ID completo: PREFIX-NUMERO
    /// Exemplo: WI-42, PRJ-1, MOD-5
    pub fn format_id(&self, number: i64) -> String {
        format!("{}-{}", self.as_str(), number)
    }

    /// Valida se um ID segue o formato correto para este prefixo
    /// Exemplo: validate("WI-42", EntityPrefix::WorkItem) -> true
    pub fn validate(&self, id: &str) -> bool {
        let prefix = self.as_str();

        // Deve começar com o prefixo correto
        if !id.starts_with(prefix) {
            return false;
        }

        // Deve ter um hífen após o prefixo
        let rest = &id[prefix.len()..];
        if !rest.starts_with('-') {
            return false;
        }

        // O restante deve ser apenas dígitos
        let digits = &rest[1..];
        !digits.is_empty() && digits.chars().all(|c| c.is_ascii_digit())
    }

    /// Extrai o número de um ID válido
    /// Retorna None se o ID for inválido
    pub fn extract_number(&self, id: &str) -> Option<i64> {
        if !self.validate(id) {
            return None;
        }

        let prefix = self.as_str();
        let rest = &id[prefix.len() + 1..]; // +1 para pular o hífen
        rest.parse().ok()
    }

    /// Detecta o prefixo de um ID
    /// Retorna None se não for um ID reconhecido
    pub fn from_id(id: &str) -> Option<Self> {
        let prefixes = [
            (EntityPrefix::WorkItem, "WI-"),
            (EntityPrefix::Project, "PRJ-"),
            (EntityPrefix::Module, "MOD-"),
            (EntityPrefix::Cycle, "CYC-"),
            (EntityPrefix::View, "VW-"),
            (EntityPrefix::Page, "PG-"),
            (EntityPrefix::Epic, "EPIC-"),
        ];

        for (prefix, pattern) in &prefixes {
            if id.starts_with(pattern) {
                // Verifica se o resto são dígitos
                let rest = &id[pattern.len()..];
                if !rest.is_empty() && rest.chars().all(|c| c.is_ascii_digit()) {
                    return Some(*prefix);
                }
            }
        }

        None
    }
}

/// Gera o próximo ID de Work Item atomically
///
/// Esta função deve ser chamada dentro de uma transação:
/// ```rust
/// let mut tx = conn.transaction()?;
/// let wi_id = generate_next_work_item_id(&mut tx, "PRJ-1")?;
/// // ... inserir o work item ...
/// tx.commit()?;
/// ```
pub fn generate_next_work_item_id(
    conn: &mut rusqlite::Connection,
    project_id: &str,
) -> Result<String, rusqlite::Error> {
    let tx = conn.transaction()?;

    // Incrementa e retorna a sequência
    let next_seq: i64 = tx.query_row(
        "UPDATE projects SET wi_sequence = wi_sequence + 1 WHERE id = ?1 RETURNING wi_sequence",
        [project_id],
        |row| row.get(0),
    )?;

    tx.commit()?;

    Ok(EntityPrefix::WorkItem.format_id(next_seq))
}

/// Gera o próximo ID de Módulo atomically
pub fn generate_next_module_id(
    conn: &mut rusqlite::Connection,
    project_id: &str,
) -> Result<String, rusqlite::Error> {
    let tx = conn.transaction()?;

    let next_seq: i64 = tx.query_row(
        "UPDATE projects SET mod_sequence = mod_sequence + 1 WHERE id = ?1 RETURNING mod_sequence",
        [project_id],
        |row| row.get(0),
    )?;

    tx.commit()?;

    Ok(EntityPrefix::Module.format_id(next_seq))
}

/// Gera o próximo ID de Ciclo atomically
pub fn generate_next_cycle_id(
    conn: &mut rusqlite::Connection,
    project_id: &str,
) -> Result<String, rusqlite::Error> {
    let tx = conn.transaction()?;

    let next_seq: i64 = tx.query_row(
        "UPDATE projects SET cyc_sequence = cyc_sequence + 1 WHERE id = ?1 RETURNING cyc_sequence",
        [project_id],
        |row| row.get(0),
    )?;

    tx.commit()?;

    Ok(EntityPrefix::Cycle.format_id(next_seq))
}

/// Valida um ID contra um prefixo específico
/// Panics em debug mode se a validação falhar (para catching de bugs em dev)
/// Em release, retorna false silenciosamente
pub fn enforce_prefix(id: &str, expected: EntityPrefix) -> bool {
    let is_valid = expected.validate(id);

    debug_assert!(
        is_valid,
        "ID {} não segue o formato esperado para {:?}",
        id, expected
    );

    is_valid
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_format_id() {
        assert_eq!(EntityPrefix::WorkItem.format_id(42), "WI-42");
        assert_eq!(EntityPrefix::Project.format_id(1), "PRJ-1");
        assert_eq!(EntityPrefix::Module.format_id(5), "MOD-5");
        assert_eq!(EntityPrefix::Cycle.format_id(12), "CYC-12");
        assert_eq!(EntityPrefix::View.format_id(99), "VW-99");
        assert_eq!(EntityPrefix::Page.format_id(7), "PG-7");
        assert_eq!(EntityPrefix::Epic.format_id(3), "EPIC-3");
    }

    #[test]
    fn test_validate() {
        assert!(EntityPrefix::WorkItem.validate("WI-42"));
        assert!(EntityPrefix::Project.validate("PRJ-1"));
        assert!(EntityPrefix::Module.validate("MOD-5"));

        assert!(!EntityPrefix::WorkItem.validate("WI-abc")); // não é número
        assert!(!EntityPrefix::WorkItem.validate("WI-")); // número vazio
        assert!(!EntityPrefix::WorkItem.validate("PROJ-1")); // prefixo errado
        assert!(!EntityPrefix::WorkItem.validate("WI42")); // sem hífen
        assert!(!EntityPrefix::Project.validate("PROJ-1")); // PRJ vs PROJ
    }

    #[test]
    fn test_from_id() {
        assert_eq!(EntityPrefix::from_id("WI-42"), Some(EntityPrefix::WorkItem));
        assert_eq!(EntityPrefix::from_id("PRJ-1"), Some(EntityPrefix::Project));
        assert_eq!(EntityPrefix::from_id("MOD-5"), Some(EntityPrefix::Module));
        assert_eq!(EntityPrefix::from_id("CYC-12"), Some(EntityPrefix::Cycle));
        assert_eq!(EntityPrefix::from_id("VW-99"), Some(EntityPrefix::View));
        assert_eq!(EntityPrefix::from_id("PG-7"), Some(EntityPrefix::Page));
        assert_eq!(EntityPrefix::from_id("EPIC-3"), Some(EntityPrefix::Epic));

        assert_eq!(EntityPrefix::from_id("PROJ-1"), None); // PROJ não é válido
        assert_eq!(EntityPrefix::from_id("INVALID"), None);
    }

    #[test]
    fn test_extract_number() {
        assert_eq!(EntityPrefix::WorkItem.extract_number("WI-42"), Some(42));
        assert_eq!(EntityPrefix::Project.extract_number("PRJ-1"), Some(1));
        assert_eq!(EntityPrefix::WorkItem.extract_number("PRJ-1"), None); // prefixo errado
    }
}
