# Diagrama entidad-relación

```mermaid
erDiagram
  roles ||--o{ users : asigna
  users ||--o| members : representa
  users ||--o| trainers : representa
  plans ||--o{ memberships : contiene
  members ||--o{ memberships : posee
  trainers ||--o{ classes : dirige
  members ||--o{ reservations : realiza
  classes ||--o{ reservations : recibe
  reservations ||--o| attendances : registra
  members ||--o{ payments : realiza
  memberships ||--o{ payments : paga
```
