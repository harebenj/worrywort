class Worry < ApplicationRecord
  STATUSES = %w[pending completed].freeze
  RESOLUTION_TYPES = %w[resolved faded].freeze
  CATEGORIES = %w[actionable non_actionable].freeze
  ACTION_TYPES = %w[checkbox message calendar_event].freeze

  belongs_to :user
  belongs_to :parent, class_name: "Worry", optional: true
  has_many :sub_worries,
           -> { ordered_for_period },
           class_name: "Worry",
           foreign_key: :parent_id,
           inverse_of: :parent,
           dependent: :restrict_with_error

  validates :content, presence: true, length: { maximum: 2000 }
  validates :notes, length: { maximum: 10000 }, allow_nil: true
  validates :status, inclusion: { in: STATUSES }
  validates :resolution_type, inclusion: { in: RESOLUTION_TYPES }, allow_nil: true
  validates :category, inclusion: { in: CATEGORIES }, allow_nil: true
  validates :action_type, inclusion: { in: ACTION_TYPES }, allow_nil: true
  validates :initial_intensity, :review_intensity,
            numericality: { only_integer: true, greater_than_or_equal_to: 1, less_than_or_equal_to: 10 },
            allow_nil: true
  validate :valid_parent_relationship

  before_save :sync_completed_at
  after_save :orphan_pending_sub_worries, if: -> { saved_change_to_status? && status == "completed" }

  scope :ordered_for_period, -> {
    order(Arel.sql("CASE WHEN status = 'pending' THEN 0 ELSE 1 END, created_at DESC"))
  }

  scope :due_on_or_before, ->(date) {
    where(scheduled_for: nil).or(where(scheduled_for: ..date))
  }

  private

  def sync_completed_at
    if status == "completed"
      self.completed_at ||= Time.current
      self.resolution_type ||= "resolved"
    else
      self.completed_at = nil
      self.resolution_type = nil
    end
  end

  def orphan_pending_sub_worries
    sub_worries.where(status: "pending").update_all(parent_id: nil, updated_at: Time.current)
  end

  def valid_parent_relationship
    return if parent_id.blank?

    if parent.nil?
      errors.add(:parent_id, "must reference an existing worry")
      return
    end

    if parent.user_id != user_id
      errors.add(:parent_id, "must belong to the same user")
    end

    if id.present? && parent_id == id
      errors.add(:parent_id, "cannot reference itself")
      return
    end

    # Guard against circular parent chains
    seen = Set.new([ id ].compact)
    cursor = parent
    while cursor
      if seen.include?(cursor.id)
        errors.add(:parent_id, "cannot create a circular relationship")
        break
      end
      seen.add(cursor.id)
      cursor = cursor.parent
    end
  end
end
