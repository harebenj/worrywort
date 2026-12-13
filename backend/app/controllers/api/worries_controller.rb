module Api
  class WorriesController < ApplicationController
    before_action :set_worry, only: [ :show, :update, :destroy, :suggest_sub_worries ]

    def index
      worries = current_user.worries.ordered_for_period.includes(:parent, :sub_worries)
      worries = worries.where(status: params[:status]) if params[:status].present?
      render json: { worries: worries.map { |worry| serialize_worry(worry) } }
    end

    def show
      render json: { worry: serialize_worry(@worry, include_sub_worries: true) }
    end

    def create
      worry = current_user.worries.new(worry_params)
      if worry.save
        render json: { worry: serialize_worry(worry) }, status: :created
      else
        render json: { errors: worry.errors.full_messages }, status: :unprocessable_entity
      end
    end

    def update
      if @worry.update(worry_update_params)
        @worry.reload
        render json: { worry: serialize_worry(@worry) }
      else
        render json: { errors: @worry.errors.full_messages }, status: :unprocessable_entity
      end
    end

    def destroy
      if @worry.destroy
        head :no_content
      else
        render json: { errors: @worry.errors.full_messages }, status: :unprocessable_entity
      end
    end

    def suggest_sub_worries
      suggestions = WorryBreakdownService.suggest_for(@worry)
      render json: { suggestions: suggestions }
    rescue WorryBreakdownService::MissingApiKeyError => e
      render json: { errors: [ e.message ] }, status: :service_unavailable
    rescue WorryBreakdownService::GenerationError => e
      render json: { errors: [ e.message ] }, status: :bad_gateway
    end

    private

    def set_worry
      @worry = current_user.worries.includes(:parent, sub_worries: [ :parent, :sub_worries ]).find(params[:id])
    rescue ActiveRecord::RecordNotFound
      render json: { errors: [ "Worry not found" ] }, status: :not_found
    end

    def worry_params
      params.require(:worry).permit(:content, :category, :parent_id, :scheduled_for, :notes, :action_type)
    end

    def worry_update_params
      params.require(:worry).permit(:content, :status, :category, :parent_id, :scheduled_for, :notes, :action_type)
    end

    def serialize_worry(worry, include_sub_worries: false)
      sub_worries = worry.sub_worries.to_a
      completed_subs = sub_worries.count { |sw| sw.status == "completed" }

      payload = {
        id: worry.id,
        content: worry.content,
        status: worry.status,
        category: worry.category,
        parent_id: worry.parent_id,
        scheduled_for: worry.scheduled_for&.iso8601,
        notes: worry.notes,
        action_type: worry.action_type,
        completed_at: worry.completed_at,
        created_at: worry.created_at,
        updated_at: worry.updated_at,
        parent: worry.parent ? {
          id: worry.parent.id,
          content: worry.parent.content,
          status: worry.parent.status
        } : nil,
        sub_worry_counts: {
          total: sub_worries.size,
          completed: completed_subs,
          pending: sub_worries.size - completed_subs
        }
      }

      if include_sub_worries
        payload[:sub_worries] = sub_worries.map { |sw| serialize_worry(sw) }
      end

      payload
    end
  end
end
