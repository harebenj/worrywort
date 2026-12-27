module Api
  class AppraisalsController < ApplicationController
    before_action :set_appraisal, only: [ :update, :destroy, :similar_proof ]

    def index
      appraisals = current_user.appraisals.recent_first.includes(:linked_worry)
      appraisals = appraisals.where(status: params[:status]) if params[:status].present?
      render json: { appraisals: AppraisalSerializer.collection(appraisals) }
    end

    def create
      appraisal = current_user.appraisals.new(appraisal_params)
      if appraisal.save
        render json: { appraisal: AppraisalSerializer.call(appraisal) }, status: :created
      else
        render json: { errors: appraisal.errors.full_messages }, status: :unprocessable_entity
      end
    end

    def update
      if @appraisal.update(appraisal_update_params)
        @appraisal.reload
        render json: { appraisal: AppraisalSerializer.call(@appraisal) }
      else
        render json: { errors: @appraisal.errors.full_messages }, status: :unprocessable_entity
      end
    end

    def destroy
      @appraisal.destroy!
      head :no_content
    end

    def similar_proof
      with_gemini_errors do
        result = AppraisalProofService.find_for(@appraisal)
        render json: result
      end
    end

    private

    def set_appraisal
      @appraisal = current_user.appraisals.includes(:linked_worry).find(params[:id])
    rescue ActiveRecord::RecordNotFound
      render json: { errors: [ "Appraisal not found" ] }, status: :not_found
    end

    def appraisal_params
      params.require(:appraisal).permit(
        :situation,
        :automatic_appraisal,
        :emotion,
        :initial_intensity
      )
    end

    def appraisal_update_params
      params.require(:appraisal).permit(
        :situation,
        :automatic_appraisal,
        :emotion,
        :initial_intensity,
        :review_intensity,
        :status,
        :classification,
        :fact_response,
        :reappraisal,
        :additional_evidence,
        :coping_statement,
        :reappraisal_prompt_used,
        :linked_worry_id
      )
    end
  end
end
