class WorryPeriodSession < ApplicationRecord
  GROUNDING_ACTIVITIES = %w[walk breathe drink media connect stretch].freeze

  belongs_to :user

  validates :session_date, presence: true
  validates :completed_at, presence: true
  validates :duration_minutes, numericality: { only_integer: true, greater_than: 0, less_than_or_equal_to: 360 }
  validates :resolved_count, :faded_count, :broken_down_count,
            numericality: { only_integer: true, greater_than_or_equal_to: 0 }
  validates :grounding_activity, inclusion: { in: GROUNDING_ACTIVITIES }, allow_nil: true

  scope :recent_first, -> { order(completed_at: :desc, id: :desc) }
end
