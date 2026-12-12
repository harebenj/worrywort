class Worry < ApplicationRecord
  STATUSES = %w[pending completed].freeze
  CATEGORIES = %w[actionable non_actionable].freeze

  belongs_to :user

  validates :content, presence: true, length: { maximum: 2000 }
  validates :status, inclusion: { in: STATUSES }
  validates :category, inclusion: { in: CATEGORIES }, allow_nil: true

  before_save :sync_completed_at

  scope :ordered_for_period, -> {
    order(Arel.sql("CASE WHEN status = 'pending' THEN 0 ELSE 1 END, created_at DESC"))
  }

  private

  def sync_completed_at
    if status == "completed"
      self.completed_at ||= Time.current
    else
      self.completed_at = nil
    end
  end
end
