# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2026_12_28_114700) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "pg_catalog.plpgsql"

  create_table "appraisals", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.text "situation", null: false
    t.text "automatic_appraisal", null: false
    t.string "emotion", null: false
    t.integer "initial_intensity"
    t.integer "review_intensity"
    t.string "status", default: "pending", null: false
    t.string "classification"
    t.string "fact_response"
    t.text "reappraisal"
    t.string "reappraisal_prompt_used"
    t.bigint "linked_worry_id"
    t.datetime "completed_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.text "additional_evidence"
    t.text "coping_statement"
    t.index ["linked_worry_id"], name: "index_appraisals_on_linked_worry_id"
    t.index ["user_id", "created_at"], name: "index_appraisals_on_user_id_and_created_at"
    t.index ["user_id", "status"], name: "index_appraisals_on_user_id_and_status"
    t.index ["user_id"], name: "index_appraisals_on_user_id"
  end

  create_table "push_subscriptions", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.text "endpoint", null: false
    t.string "p256dh", null: false
    t.string "auth", null: false
    t.string "user_agent"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["endpoint"], name: "index_push_subscriptions_on_endpoint", unique: true
    t.index ["user_id"], name: "index_push_subscriptions_on_user_id"
  end

  create_table "sessions", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.string "token_digest", null: false
    t.string "user_agent"
    t.datetime "last_used_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["token_digest"], name: "index_sessions_on_token_digest", unique: true
    t.index ["user_id"], name: "index_sessions_on_user_id"
  end

  create_table "users", force: :cascade do |t|
    t.string "name", null: false
    t.string "email", null: false
    t.string "password_digest", null: false
    t.boolean "admin", default: false, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "invite_token_digest"
    t.datetime "invite_expires_at"
    t.datetime "invite_accepted_at"
    t.index ["email"], name: "index_users_on_email", unique: true
    t.index ["invite_token_digest"], name: "index_users_on_invite_token_digest", unique: true
  end

  create_table "worries", force: :cascade do |t|
    t.text "content", null: false
    t.string "status", default: "pending", null: false
    t.string "category"
    t.datetime "completed_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.bigint "user_id", null: false
    t.bigint "parent_id"
    t.date "scheduled_for"
    t.text "notes"
    t.string "action_type"
    t.string "resolution_type"
    t.integer "initial_intensity"
    t.integer "review_intensity"
    t.index ["created_at"], name: "index_worries_on_created_at"
    t.index ["parent_id"], name: "index_worries_on_parent_id"
    t.index ["status"], name: "index_worries_on_status"
    t.index ["user_id", "scheduled_for"], name: "index_worries_on_user_id_and_scheduled_for"
    t.index ["user_id"], name: "index_worries_on_user_id"
  end

  create_table "worry_period_sessions", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.date "session_date", null: false
    t.integer "duration_minutes", default: 30, null: false
    t.integer "resolved_count", default: 0, null: false
    t.integer "faded_count", default: 0, null: false
    t.integer "broken_down_count", default: 0, null: false
    t.string "grounding_activity"
    t.datetime "completed_at", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["user_id", "completed_at"], name: "index_worry_period_sessions_on_user_id_and_completed_at"
    t.index ["user_id", "session_date"], name: "index_worry_period_sessions_on_user_id_and_session_date"
    t.index ["user_id"], name: "index_worry_period_sessions_on_user_id"
  end

  create_table "worry_settings", force: :cascade do |t|
    t.string "worry_time", default: "18:00", null: false
    t.integer "worry_duration_minutes", default: 30, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.bigint "user_id", null: false
    t.string "timezone", default: "America/New_York", null: false
    t.boolean "push_enabled", default: true, null: false
    t.date "last_notified_on"
    t.index ["user_id"], name: "index_worry_settings_on_user_id", unique: true
  end

  add_foreign_key "appraisals", "users"
  add_foreign_key "appraisals", "worries", column: "linked_worry_id", on_delete: :nullify
  add_foreign_key "push_subscriptions", "users"
  add_foreign_key "sessions", "users"
  add_foreign_key "worries", "users"
  add_foreign_key "worries", "worries", column: "parent_id", on_delete: :restrict
  add_foreign_key "worry_period_sessions", "users"
  add_foreign_key "worry_settings", "users"
end
